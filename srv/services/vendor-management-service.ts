import {
    Contracts,
    ContractStatusVH,
    User,
    Users,
    Vendor,
    VendorCertificateWithStatus,
    VendorOverview,
    QuestionnaireAnswer,
    BTPIASUser,
    VendorQuestionnaire
} from "#cds-models/VendorManagementService";
import cds, { Request } from "@sap/cds";
import logger from "cf-nodejs-logging-support";
import { autoInjectable, container } from "tsyringe";
import { I18n } from "../i18n/i18n";
import { DMSService } from "../integrations/dms-service";
import { OPALCONSTANTS, SERVERMESSAGES } from "../literals/constants";
import {
    CertificateStatusPriorities,
    ContractStatusPriorities,
    ExternalVendorUserRole,
    PrequalificationStatus,
    PrequalificationStatusPriorities
} from "../literals/enums";
import AttachmentUtils from "../utils/attachment-utils";
import { UserManagementHelperService } from "./user-management-service";
import { GraphService } from "../integrations/graph-service";
import { Message } from "@microsoft/microsoft-graph-types";
import { QuestionnaireQuestion } from "#cds-models/opal/esourcing";
/**
 * A helper class for managing vendor-management handlers
 */
@autoInjectable()
export class VendorService {
    dmsService: DMSService = container.resolve(DMSService);
    graphService: GraphService = container.resolve(GraphService);
    userService: UserManagementHelperService = container.resolve(UserManagementHelperService);
    /**
     * Handles post-creation logic for vendors by initiating the creation of associated user accounts in an external Identity Access Management (IAM) system.
     * This method is triggered after a new vendor record is successfully created in the database.
     *
     * @param data The vendor data that has just been created, including any associated user details.
     * @param req The request object, used to pass along the context and for error handling.
     *
     */
    public async onAfterVendorCreate(data: Vendor, req: Request) {
        if (data.users && data.users?.length > 0) {
            try {
                await this.userService.createUsersInIAS(data.users);
            } catch (error) {
                const e = error as string;
                req.reject(400, e);
            }
        }
    }

    /**
     * Initiates the creation of user accounts in an external IAM system after a new user is added to a vendor.
     * This method is triggered immediately after a user associated with a vendor is successfully created.
     *
     * @param data The vendor data that includes the newly created user information.
     * @param req The request object, providing context and error handling capabilities.
     *
     */
    public async onBeforeUserCreate(data: User, req: Request) {
        //Check if the user is already exist in BTP table it means user is already exist in ias.
        const db = await cds.connect.to("db");
        const { BTPIASUsers } = db.entities("opal.esourcing");

        const btpIASUser = await SELECT.one.from(BTPIASUsers).where({ email: data.email });
        if (btpIASUser) {
            return;
        } else {
            const user: Users = [];
            user.push(data);
            try {
                await this.userService.createUsersInIAS(user);
            } catch (error) {
                const e = error as string;
                req.reject(400, e);
            }
        }
    }

    /**
     * Intercepts before user data is updated to manage user roles and group memberships in an external IAM system.
     * This method is triggered before a user's data is updated in the local database, and it adjusts the user's group
     * memberships based on their new role, if the role has changed.
     *
     * @param req The request object containing the user data update.
     *
     * Workflow:
     * 1. Checks if the role data is present in the request.
     * 2. Retrieves the corresponding vendor user from the `VendorUsers` entity using the user ID from the request.
     * 3. If the vendor user is found, fetches the corresponding BTP IAS user from the `BTPIASUsers` entity.
     * 4. Depending on the new role specified in the request, updates the user's groups in the IAM system to reflect the new role.
     *    - Admin role: Assigns the user to the Admin group and removes them from the Representative group.
     *    - Representative role: Assigns the user to the Representative group and removes them from the Admin group.
     *
     * Error Handling:
     * - If any database queries fail, or if the user/group update in the IAM system fails, logs the error and may throw an exception
     *   to prevent corrupt or incomplete data updates.
     *
     * Note:
     * - This method assumes that the user roles and group names are correctly configured in both the local database and the IAM system.
     * - This method should be registered as a 'before' hook for update operations on the `VendorUsers` entity.
     */
    public async onBeforeUserUpdate(req: Request) {
        const { data } = req;
        const db = await cds.connect.to("db");
        const { BTPIASUsers, VendorUsers } = db.entities("opal.esourcing");
        //if there is a role change update the user group in IAS.
        if (data.role) {
            const vendorUser = await SELECT.one.from(VendorUsers).where({ id: data.id });
            if (vendorUser) {
                const btpIASUser = await SELECT.one.from(BTPIASUsers).where({ email: vendorUser.email });
                if (btpIASUser) {
                    if (data.role == OPALCONSTANTS.ADMIN) {
                        this.userService.toggleUserGroups(btpIASUser.id, ExternalVendorUserRole.Admin, ExternalVendorUserRole.Representative);
                    } else {
                        this.userService.toggleUserGroups(btpIASUser.id, ExternalVendorUserRole.Representative, ExternalVendorUserRole.Admin);
                    }
                }
            }
        }
    }

    /**
     * Blocks a vendor by setting their isActive status to false.
     * @param vendorID The unique identifier of the vendor, either as a string or an object.
     * @returns A promise that resolves when the vendor is successfully blocked.
     */
    public async blockVendor(vendorID: string | object) {
        await UPDATE(Vendor).byKey(vendorID).set({ isActive: false });
    }

    /**
     * UN Blocks a vendor by setting their isActive status to true.
     * @param vendorID The unique identifier of the vendor, either as a string or an object.
     * @returns A promise that resolves when the vendor is successfully blocked.
     */
    public async unBlockVendor(vendorID: string | object) {
        await UPDATE(Vendor).byKey(vendorID).set({ isActive: true });
    }

    /**
     * Updates the status for a single vendor or an array of vendors.
     * @param results The vendor or array of vendors to update.
     * @returns The vendor(s) with updated statuses.
     */
    public async addVendorOverviewStatuses(results: VendorOverview) {
        // Check if results is an array (multiple vendors) or a single object (one vendor)
        if (Array.isArray(results)) {
            // Handle multiple vendors
            return Promise.all(
                results.map(async (vendor) => {
                    return await this.appendStatuses(vendor);
                })
            );
        } else if (results) {
            // Handle single vendor
            return await this.appendStatuses(results);
        }
        return results;
    }
    /**
     * Checks the file type before uploading to ensure it is not illegal.
     * @param req The request object containing the file data.
     * @returns An error message if the file type is illegal, otherwise proceeds with the upload.
     */
    public async checkFileBeforeUpload(req: Request) {
        try {
            if (await AttachmentUtils.isFileTypeIllegal(req.data)) {
                logger.info(SERVERMESSAGES.ILLEGAL_ATTACHMENT);
                return req.error(403, SERVERMESSAGES.ILLEGAL_ATTACHMENT);
            }
        } catch (error: unknown) {
            // Assume error is an object with potential code and message properties
            const errorCode =
                typeof error === "object" && error !== null && "code" in error && typeof (error as { code: unknown }).code === "number"
                    ? (error as { code: number }).code
                    : 500;

            const errorMessage =
                typeof error === "object" && error !== null && "message" in error && typeof (error as { message: unknown }).message === "string"
                    ? (error as { message: string }).message
                    : SERVERMESSAGES.UNEXPECTED_ERROR;

            logger.info(`Error Code: ${errorCode}, Error Message: ${errorMessage}`, error);
            return req.error(500, SERVERMESSAGES.UNEXPECTED_ERROR);
        }
    }

    /**
     * Retrieves attachment data and returns it to the client.
     * @param req The request object containing the attachment ID.
     */
    public async readAttachment(req: Request) {
        const { data } = req;
        const db = await cds.connect.to("db");
        const { Attachments } = db.entities;
        const attachmentID = data.ID;
        const attachmentData = await SELECT.one.from(Attachments).where({ id: attachmentID });
        if (!attachmentData) {
            const message = await I18n.getTextfromi18n("NO_ATTACHMENT_FOUND", [attachmentID]);
            return req.reject(404, message);
        }
        if (!attachmentData.dmsID) return req.reject(404, SERVERMESSAGES.DMS_NO_FILE);
        const fileContent = await this.dmsService.getFileById(attachmentData.dmsID);
        if (!fileContent) return req.reject(404, SERVERMESSAGES.DMS_NO_FILE);

        // req.res.setHeader("Content-Type", fileContent.mediaType);
        // req.res.setHeader("Content-Disposition", "inline;filename=" + contentDisposition(`"${fileContent.fileName}"`));
        // return {
        //     value: Readable.from(fileContent.content),
        //   }
        const headers = {
            "Content-Type": fileContent.mediaType,
            "Content-Disposition": `inline; filename="${fileContent.fileName}"`
        };
        req.reply({
            headers: headers,
            body: fileContent.content
        });
    }
    /**
     * Creates a new attachment in the DMS from a request payload.
     * @param req The request object containing the attachment details.
     */
    public async createAttachment(req: Request) {
        try {
            const db = await cds.connect.to("db");
            const { Attachments } = db.entities;
            const attachmentID = req.data.ID;
            const attachmentData = await SELECT.one.from(Attachments).where({ id: attachmentID });
            if (!attachmentData) {
                const message = await I18n.getTextfromi18n("NO_ATTACHMENT_FOUND", [attachmentID]);
                return req.reject(404, message);
            }
            const fileBuffer = await AttachmentUtils.getFileBufferFromHTTPReq(req.data.content);
            const dmsFileID = await this.dmsService.createAttachment(attachmentData.fileName, attachmentData.mimeType, fileBuffer);
            if (!dmsFileID) return req.reject(404, SERVERMESSAGES.DMS_UPLOAD_FAIL);
            attachmentData.dmsID = dmsFileID;
            // Update with dms id
            return await UPDATE(Attachments, { ID: attachmentData.ID }).with(attachmentData);
        } catch (error: unknown) {
            // Assume error is an object with potential code and message properties
            const errorCode =
                typeof error === "object" && error !== null && "code" in error && typeof (error as { code: unknown }).code === "number"
                    ? (error as { code: number }).code
                    : 500;

            const errorMessage =
                typeof error === "object" && error !== null && "message" in error && typeof (error as { message: unknown }).message === "string"
                    ? (error as { message: string }).message
                    : SERVERMESSAGES.UNEXPECTED_ERROR;

            logger.info(`Error Code: ${errorCode}, Error Message: ${errorMessage}`, error);
            return req.error(500, SERVERMESSAGES.UNEXPECTED_ERROR);
        }
    }

    /**
     * Invites a list of email recipients to complete a questionnaire.
     *
     * @param {string[]} emails - An array of email addresses to invite.
     * @param {string} templateId - The ID of the questionnaire template to use.
     * @param {string} vendorId - The ID of the vendor to associate with the questionnaire.
     * @param {string} comments - Additional comments to include in the invitation email.
     * @returns {Promise<void>} A promise that resolves when the invitation process is complete.
     * @throws {Error} If the template or user is not found, or if the questionnaire already exists for the vendor.
     */
    public async inviteToQuestionnaire(emails: string[], templateId: string, vendorId: string, comments: string): Promise<void> {
        // Fetch tempplate name
        const db = await cds.connect.to("db");
        const { QuestionnaireTemplates, VendorQuestionnaire, QuestionnaireResults, QuestionnaireQuestions, BTPIASUsers } =
            db.entities("opal.esourcing");
        const template = await SELECT.one.from(QuestionnaireTemplates).where({ ID: templateId });
        if (!template) {
            throw new Error("Template not found");
        }
        const users: BTPIASUser[] = [];
        // Find the user from email
        for (const email of emails) {
            const user = await SELECT.one.from(BTPIASUsers).where({ email: email });
            if (!user) {
                throw new Error("User not found");
            } else {
                users.push(user);
            }
        }
        if (!users || users.length === 0) {
            throw new Error("User not found");
        }

        const sourcingManagers = await SELECT.from(Users).where({ parentId: vendorId });

        //  Also check if the same template is already in Prequlified status for the same vendor
        const vendorQuestionnaires: VendorQuestionnaire[] = await SELECT.from(VendorQuestionnaire).where({ vendor_ID: vendorId });
        if (vendorQuestionnaires && vendorQuestionnaires.length > 0) {
            for (const questionnaire of vendorQuestionnaires) {
                const questionnaireStatus: string = questionnaire.status ? questionnaire.status : "None";
                if (
                    questionnaire.templateId === templateId &&
                    this.getPrequalificationStatusPriority(questionnaireStatus) >=
                        this.getPrequalificationStatusPriority(PrequalificationStatus.Expiring)
                ) {
                    throw new Error(await I18n.getTextfromi18n("ERR_PRE_QUES_ALREADY_EXIST"));
                }
            }
        }

        //If not already exist create entry in VendorQuestionnaire and also in QuestionnaireResults
        await INSERT.into(VendorQuestionnaire).entries({
            vendor_ID: vendorId,
            templateId: templateId,
            templateName: template.templateName,
            status: PrequalificationStatus.Invited
        });

        //Create a new entry in QuestionnaireAnswers by fetching all the questions from QuestionnaireQuestions

        const questionAnswers: QuestionnaireAnswer[] = [];
        const questions = await SELECT.from(QuestionnaireQuestions).where({ template_ID: templateId });
        questions.forEach((question: QuestionnaireQuestion) => {
            questionAnswers.push({
                questionId: question.questionId
            });
        });

        //Create a new entry in QuestionnaireResults
        await INSERT.into(QuestionnaireResults).entries({ vendor_ID: vendorId, templateId: templateId, questionnaireAnswers: questionAnswers });
        let assitanceMessage = "";
        if (sourcingManagers.length > 0) {
            assitanceMessage = `If you need any assistance, please reach out to ${sourcingManagers[0].firstName} ${sourcingManagers[0].lastName} at ${sourcingManagers[0].email}`;
        }
        const addComments = comments ? `Additional Comments: ${comments}` : "";
        users.forEach((user) => {
            const content = `
            <h1>Hi ${user.firstName},</h1>
            <p>Please use the below link to access the Opal eSOURCE Vendor Portal:</p>
            <p><a href="https://opaldev.launchpad.cfapps.ap20.hana.ondemand.com/site/default#VendorMgmt-manage?sap-ui-app-id-hint=saas_approuter_au.com.opal.esource.vendormgmt">Questionnaire</a></p>
            <p>${assitanceMessage}</p>
            <p>Note: This questionnaire will expire after 14 days if not accessed and your account will be deactivated.</p>
            <p>${addComments}</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>`;

            // Construct email
            const emailContent: Message = {
                toRecipients: [
                    {
                        emailAddress: {
                            address: user.email
                        }
                    }
                ],
                subject: "You’ve Been Assigned a Questionnaire!",
                body: {
                    content: content,
                    contentType: "html"
                }
            };
            this.graphService.sendEmail(emailContent);
        });
    }

    public async updateStatusesAndSendNotification() {
        //Update Certificate Statuses
    }

    /** PRIVATE METHODS */

    /**
     * Appends the certificate status to a vendor object.
     * @param vendor The vendor to update.
     * @returns The updated vendor object.
     */
    private async appendStatuses(vendor: VendorOverview) {
        const status = await this.determineCertificateStatus(vendor);
        vendor.certificateStatus = status ?? ""; // Provide a default value in case of null or undefined
        const contractStatus = await this.determineContractStatus(vendor);
        const contractStatusText = contractStatus && (await SELECT.one(ContractStatusVH).where({ code: contractStatus }));
        vendor.contractStatus = contractStatusText?.description ?? "";
        return vendor;
    }
    /**
     * Determines the contract status based on the vendor's contract.
     * @param vendor The vendor whose contracts are to be checked.
     * @returns The status of the contracts.
     */
    private async determineContractStatus(vendor: VendorOverview) {
        const contracts = await SELECT.from(Contracts).where({ vendor_ID: vendor.ID });
        if (contracts.length > 0) {
            // Assuming a function `statusToPriority` maps statuses to numeric values where lower means more critical
            const lowestStatus = contracts.reduce((min, contract) => {
                const currentPriority = this.getContractStatusPriority(contract.status?.code);
                const minPriority = this.getContractStatusPriority(min.status?.code);
                return currentPriority < minPriority ? contract : min;
            }, contracts[0]);
            return lowestStatus.status;
        } else {
            return "No Certificates"; // or some default value
        }
    }
    /**
     * Determines the certificate status based on the vendor's certificates.
     * @param vendor The vendor whose certificates are to be checked.
     * @returns The status of the certificates.
     */
    private async determineCertificateStatus(vendor: VendorOverview) {
        const certificates = await SELECT.from(VendorCertificateWithStatus).where({ vendor_ID: vendor.ID });
        await SELECT.from(Contracts);
        if (certificates.length > 0) {
            // Assuming a function `statusToPriority` maps statuses to numeric values where lower means more critical
            const lowestStatus = certificates.reduce((min, certificate) => {
                const currentPriority = this.getCertificateStatusPriority(certificate.status);
                const minPriority = this.getCertificateStatusPriority(min.status);
                return currentPriority < minPriority ? certificate : min;
            }, certificates[0]);
            return lowestStatus.status;
        } else {
            return "No Certificates"; // or some default value
        }
    }
    /**
     * Maps a certificate status to its priority level for comparison purposes.
     * @param status The status to convert.
     * @returns The priority level of the status.
     */
    private getCertificateStatusPriority(status: string | undefined | null): number {
        return CertificateStatusPriorities[status as keyof typeof CertificateStatusPriorities] ?? CertificateStatusPriorities.NoCertificates;
    }
    /**
     * Maps a contract status to its priority level for comparison purposes.
     * @param status The status to convert.
     * @returns The priority level of the status.
     */
    private getContractStatusPriority(status: string | undefined | null): number {
        return ContractStatusPriorities[status as keyof typeof ContractStatusPriorities] ?? ContractStatusPriorities["No Contracts"];
    }

    /**
     * Retrieves the priority of a given prequalification status.
     *
     * @param status - The prequalification status as a string. It can be undefined or null.
     * @returns The priority of the given prequalification status. If the status is not found, returns the priority for 'None'.
     */
    private getPrequalificationStatusPriority(status: string | undefined | null): number {
        return PrequalificationStatusPriorities[status as keyof typeof PrequalificationStatusPriorities] ?? PrequalificationStatusPriorities.None;
    }
}
