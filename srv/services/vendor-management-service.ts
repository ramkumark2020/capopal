import { CertificationStatus, QuestionnaireResult, VendorManagementPermissions } from "#cds-models/opal/esourcing";
import {
    Certificate,
    Contracts,
    ContractStatusVH,
    QuestionnaireAnswer,
    QuestionnaireComment,
    QuestionnaireDepartmentScore,
    QuestionnaireDepartmentStatu,
    QuestionnaireHeader,
    QuestionnaireScore,
    ScoringTemplate,
    Users,
    UsersList,
    Vendor,
    VendorOverview,
    VendorQuestionnaire,
    Certificates
} from "#cds-models/VendorManagementService";
import cds, { Request } from "@sap/cds";
import logger from "cf-nodejs-logging-support";
import { randomUUID } from "crypto";
import { autoInjectable, container } from "tsyringe";
import { I18n } from "../i18n/i18n";
import { DMSService } from "../integrations/dms-service";
import { GraphService } from "../integrations/graph-service";
import { OPALCONSTANTS, XSSCOPES } from "../literals/constants";
import {
    CalculatedVendorStatus,
    CertificateStatusPriorities,
    ContractStatusPriorities,
    DepartmentStatuses,
    ExternalVendorUserRole,
    PrequalificationStatus,
    PrequalificationStatusPriorities,
    QuestionnaireActions,
    QuestionnaireDepartments
} from "../literals/enums";
import { MyError } from "../types/common-types";
import { UserManagementHelperService } from "./user-management-service";
import { EmailService } from "./email-service";
import moment from "moment";
import { GeneralHTTPException } from "../exceptions/custom-exceptions";
import { QuestionnaireTemplate } from "#cds-models/ManageMasterDataService";
/**
 * A helper class for managing vendor-management handlers
 */
@autoInjectable()
export class VendorService {
    dmsService: DMSService = container.resolve(DMSService);
    graphService: GraphService = container.resolve(GraphService);
    userService: UserManagementHelperService = container.resolve(UserManagementHelperService);
    emailService: EmailService = container.resolve(EmailService);

    /**
     * Initiates the creation of user accounts in an external IAM system after a new user is added to a vendor.
     * This method is triggered immediately after a user associated with a vendor is successfully created.
     *
     * @param data The vendor data that includes the newly created user information.
     * @param req The request object, providing context and error handling capabilities.
     *
     */
    public async onBeforeUserCreate(data: UsersList, req: Request) {
        //Check if the user is already exist in BTP table it means user is already exist in ias.
        const db = await cds.connect.to("db");
        const { BTPIASUsers, UsersList } = db.entities("opal.esourcing");
        //Validate there is only one admin user
        if (data.role == OPALCONSTANTS.ADMIN) {
            const adminUsers = await SELECT.from(UsersList).where({ role: OPALCONSTANTS.ADMIN, vendor_ID: data.vendor_ID, isActive: true });
            if (adminUsers.length > 0) {
                req.reject(400, await I18n.getTextfromi18n("ADMIN_USER_ALREADY_EXIST"));
            }
        }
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
     * Handles the "Vendor Update and Vendor Create " event to perform validation before updating a vendor.
     *
     * This function checks if the provided `sapVendorID` in the request data already exists
     * in the `Vendors` entity. If a vendor with the same `sapVendorID` is found, the request
     * is rejected with a 400 status code and an appropriate error message.
     *
     * @param req - The request object containing the data for the vendor update.
     * @throws Will reject the request with a 400 status code if the `sapVendorID` already exists.
     */
    public async checkSAPVendorIdExist(req: Request) {
        const { data } = req;
        const { Vendors } = cds.entities("opal.esourcing");
        if (data.sapVendorID) {
            const vendor: Vendor = await SELECT.one.from(Vendors).where({ sapVendorID: data.sapVendorID });
            if (vendor) {
                req.reject(400, await I18n.getTextfromi18n("SAP_VENDOR_ID_ALREADY_EXIST"));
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
        const { BTPIASUsers, UsersList } = db.entities("opal.esourcing");
        //if there is a role change update the user group in IAS.
        if (data.role) {
            const vendorUser = await SELECT.one.from(UsersList).where({ ID: data.ID });
            if (vendorUser) {
                const btpIASUser = await SELECT.one.from(BTPIASUsers).where({ email: vendorUser.email });
                if (btpIASUser) {
                    if (data.role == OPALCONSTANTS.ADMIN) {
                        this.userService.toggleUserGroups(btpIASUser.ID, ExternalVendorUserRole.Admin, ExternalVendorUserRole.Representative);
                    } else {
                        this.userService.toggleUserGroups(btpIASUser.ID, ExternalVendorUserRole.Representative, ExternalVendorUserRole.Admin);
                    }
                }
            } else {
                throw new Error("User not found");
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
        //Find all the vendor Users and deactivate them
        const { UsersList } = cds.entities("opal.esourcing");
        const vendorUsers = await SELECT.from(UsersList).where({ vendor_ID: vendorID });
        if (vendorUsers.length > 0) {
            vendorUsers.forEach(async (user: UsersList) => {
                await this.userService.toggleUserStatus(user.email as string, false);
            });
        }
    }

    /**
     * UN Blocks a vendor by setting their isActive status to true.
     * @param vendorID The unique identifier of the vendor, either as a string or an object.
     * @returns A promise that resolves when the vendor is successfully blocked.
     */
    public async unBlockVendor(vendorID: string | object) {
        await UPDATE(Vendor).byKey(vendorID).set({ isActive: true });
        //Find all the vendor Users and activate them
        const { UsersList } = cds.entities("opal.esourcing");
        const vendorUsers = await SELECT.from(UsersList).where({ vendor_ID: vendorID });
        if (vendorUsers.length > 0) {
            vendorUsers.forEach(async (user: UsersList) => {
                await this.userService.toggleUserStatus(user.email as string, false);
            });
        }
    }

    /**
     * Enriches vendor overview data by adding additional computed fields and statuses.
     *
     * This method processes the provided vendor overview data (either a single object or an array of objects)
     * and enriches it by:
     * - Adding vendor overview statuses using the `addVendorOverviewStatuses` method.
     * - Converting arrays of descriptions (e.g., sites, business units, regions, procurement categories,
     *   and strategic sourcing managers) into comma-separated strings for easier display.
     *
     * @param results - The vendor overview data to be enriched. Can be a single `VendorOverview` object or an array of them.
     * @param req - The request object, used for additional context or data retrieval.
     *
     * @returns The enriched vendor overview data with additional computed fields.
     */
    public async enrichVendorOverviewData(results: VendorOverview[] | VendorOverview, req: Request) {
        const resultsWithStatus = await this.addVendorOverviewStatuses(results, req);
        //For each Vendor site, businessUnits array convert in to comma separated string
        if (Array.isArray(resultsWithStatus)) {
            resultsWithStatus.forEach((vendor: VendorOverview) => {
                this.enrichVendorData(vendor);
            });
        } else if (resultsWithStatus) {
            this.enrichVendorData(resultsWithStatus);
        }
        if (resultsWithStatus && resultsWithStatus instanceof Array) {
            // Check for duplicate entries in the results and remove them
            const uniqueResults = resultsWithStatus.filter((result: VendorOverview, index: number, self: VendorOverview[]) => {
                return (
                    index ===
                    self.findIndex(
                        (r: VendorOverview) => r.ID === result.ID && r.templateId === result.templateId && r.departmentId === result.departmentId
                    )
                );
            });
            return uniqueResults;
        }
        return resultsWithStatus;
    }
    /**
     * Updates the status for a single vendor or an array of vendors.
     * @param results The vendor or array of vendors to update.
     * @req The request object containing the filter.
     * @returns The vendor(s) with updated statuses.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async addVendorOverviewStatuses(results: VendorOverview[] | VendorOverview, req: any) {
        const filterStr = req._.req.query.$filter;
        const contractStatus = filterStr?.includes("contractStatus eq")
            ? filterStr
                  .match(/contractStatus eq ('[^']+'|[^ and]+)/g)
                  ?.flatMap((status: string) => status.replace("contractStatus eq ", "").replace(/'/g, "").trim().split(" or "))
            : null;
        const certificateStatus = filterStr?.includes("certificateStatus eq")
            ? filterStr
                  .match(/certificateStatus eq ('[^']+'|[^ and]+)/g)
                  ?.flatMap((status: string) => status.replace("certificateStatus eq ", "").replace(/'/g, "").trim().split(" or "))
            : null;
        const prequalificationStatus = filterStr?.includes("preQualificationStatus eq")
            ? filterStr
                  .match(/preQualificationStatus eq ('[^']+'|[^ and]+)/g)
                  ?.flatMap((status: string) => status.replace("preQualificationStatus eq ", "").replace(/'/g, "").trim().split(" or "))
            : null;
        // Check if results is an array (multiple vendors) or a single object (one vendor)
        if (Array.isArray(results)) {
            // Handle multiple vendors
            const updatedResults = await Promise.all(
                results.map(async (vendor) => {
                    return await this.appendStatuses(vendor);
                })
            );

            return updatedResults.filter((vendor) => {
                const contractStatusMatch = contractStatus ? contractStatus.includes(vendor.contractStatus) : true;
                const certificateStatusMatch = certificateStatus ? certificateStatus.includes(vendor.certificateStatus) : true;
                const prequalificationStatusMatch = prequalificationStatus ? prequalificationStatus.includes(vendor.preQualificationStatus) : true;

                return contractStatusMatch && certificateStatusMatch && prequalificationStatusMatch;
            });
        } else if (results) {
            // Handle single vendor
            const updatedResult = await this.appendStatuses(results);

            const contractStatusMatch = contractStatus ? updatedResult.contractStatus === contractStatus : true;
            const certificateStatusMatch = certificateStatus ? updatedResult.certificateStatus === certificateStatus : true;
            const prequalificationStatusMatch = prequalificationStatus ? updatedResult.preQualificationStatus === prequalificationStatus : true;

            if (contractStatusMatch && certificateStatusMatch && prequalificationStatusMatch) {
                return updatedResult;
            } else {
                return null;
            }
        }

        return results;
    }

    /**
     * Updates the status for a single vendor or an array of vendors.
     * @param results The vendor or array of vendors to update.
     * @returns The vendor(s) with updated statuses.
     */
    public async addVendorsStatuses(results: VendorOverview) {
        // Check if results is an array (multiple vendors) or a single object (one vendor)
        if (!Array.isArray(results)) {
            const prequalificationStatus = await this.determinePrequalificationStatus(results);
            results.preQualificationStatus = prequalificationStatus ?? PrequalificationStatus.NotInvited; // Provide a default value in case of null or undefined
            return results;
        }
        return results;
    }

    /**
     * Calculate the status of the certificate based on the expiry date.
     * @param results
     * @returns
     */
    public async enrichCertificateData(certificates: Certificate[]): Promise<Certificate[]> {
        const results = await this.filterCertiticates(certificates);
        return results;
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
    public async inviteToQuestionnaire(emails: string[], templateId: string, vendorId: string, comments: string): Promise<string> {
        // Fetch tempplate name
        const { QuestionnaireTemplates, UsersList, QuestionnaireResults, VendorQuestionnaire } = cds.entities("opal.esourcing");
        const vendorQuestionnaires: VendorQuestionnaire[] = await SELECT.from(VendorQuestionnaire).where({ vendor_ID: vendorId });
        //Check if the vendor already has a questionnaire with status < Expiring
        if (vendorQuestionnaires.length > 0) {
            const lowestStatus = vendorQuestionnaires.reduce((min, questionnaire) => {
                const currentPriority = this.getPrequalificationStatusPriority(questionnaire.status);
                const minPriority = this.getPrequalificationStatusPriority(min.status);
                return currentPriority < minPriority ? questionnaire : min;
            }, vendorQuestionnaires[0]);
            if (
                this.getPrequalificationStatusPriority(lowestStatus.status) <
                    this.getPrequalificationStatusPriority(PrequalificationStatus.Expiring) &&
                lowestStatus.status !== PrequalificationStatus.Rejected
            ) {
                throw new GeneralHTTPException(await I18n.getTextfromi18n("ERR_PRE_QUES_ALREADY_EXIST"), 400);
            }
        }
        const template = await SELECT.one.from(QuestionnaireTemplates).where({ ID: templateId });
        if (!template) {
            throw new GeneralHTTPException(await I18n.getTextfromi18n("TEMPLATE_NOT_FOUND"), 400);
        }
        const users: UsersList[] = [];
        // Find the user from email
        for (const email of emails) {
            const user = await SELECT.one.from(UsersList).where({ email: email });
            if (!user) {
                throw new GeneralHTTPException(await I18n.getTextfromi18n("ERR_USER_NOT_FOUND", [email]), 400);
            } else {
                users.push(user);
            }
        }
        if (!users || users.length === 0) {
            throw new GeneralHTTPException(await I18n.getTextfromi18n("ERR_USER_NOT_FOUND"), 400);
        }

        const sourcingManagers = await this.userService.getSourcingManagersByVendor(vendorId);
        // Validate if the same template is already in Prequlified status for the same vendor
        const templateEntriesNotExist = await this.validateQuestionnaireTemplate(vendorId, templateId);

        if (templateEntriesNotExist) {
            // Create entries for the questionnaire
            const resultsId = await this.createEntriesForQuestionnaire(vendorId, templateId, template.templateName);
            await this.emailService.sendInviteToQuestionnaireEmail(sourcingManagers, users, comments, resultsId);
        } else {
            const vendorQuestionnaire: VendorQuestionnaire = await SELECT.one.from(VendorQuestionnaire).where({ vendor_ID: vendorId });
            const questionnaireResults: QuestionnaireResult = await SELECT.one
                .from(QuestionnaireResults)
                .where({ vendorQuestionnaire_ID: vendorQuestionnaire.ID });
            if (questionnaireResults)
                await this.emailService.sendInviteToQuestionnaireEmail(sourcingManagers, users, comments, questionnaireResults?.ID as string);
        }
        //Send email to the users

        return await I18n.getTextfromi18n("SUCCESS_MESSAGE");
    }

    /**
     * Retrieves the header information for a questionnaire based on the provided results ID.
     *
     * @param {string} resultsId - The ID of the questionnaire results to retrieve the header for.
     * @returns {Promise<QuestionnaireHeader>} A promise that resolves to the questionnaire header information.
     * @throws {Error} If the results ID is not provided.
     * @throws {Error} If no results are found for the provided results ID.
     * @throws {Error} If no vendor is found for the selected questionnaire.
     */
    public async getQuestionnaireHeader(resultsId: string): Promise<QuestionnaireHeader> {
        if (!resultsId) {
            throw new Error("Results Id is required");
        }
        const db = await cds.connect.to("db");
        const { VendorQuestionnaire, QuestionnaireDepartmentStatus, Vendors, QuestionnaireResults } = db.entities("opal.esourcing");
        const result: QuestionnaireResult = await SELECT.one.from(QuestionnaireResults).where({ ID: resultsId });
        if (!result) {
            throw new Error("Results not found");
        }
        const vendorQuestionniare: VendorQuestionnaire = await SELECT.one.from(VendorQuestionnaire).where({ ID: result.vendorQuestionnaire_ID });
        const vendor: Vendor | null = await SELECT.one.from(Vendors).where({ ID: vendorQuestionniare.vendor_ID });
        if (!vendor) {
            throw new Error("Vendor not found for selected questionnaire");
        }
        const departmentStatus = await SELECT.from(QuestionnaireDepartmentStatus).where({ questionnaireResults_ID: resultsId });
        const departmentStatuses: QuestionnaireDepartmentStatu[] = departmentStatus.map((deptStatus: QuestionnaireDepartmentStatu) => {
            return {
                departmentId: deptStatus.departmentId,
                status: deptStatus.status,
                modifiedAt: deptStatus.modifiedAt
            };
        });

        // find latest modifiedAt from departmentStatuses
        departmentStatuses.sort((a: QuestionnaireDepartmentStatu, b: QuestionnaireDepartmentStatu) => {
            return new Date(b.modifiedAt ?? 0).getTime() - new Date(a.modifiedAt ?? 0).getTime();
        });

        const questionnaireHeader: QuestionnaireHeader = {
            resultsId: resultsId,
            questionnaireStatus: vendorQuestionniare.status,
            vendorName: vendor.name,
            vendorId: vendor.ID,
            questionnaireType: vendorQuestionniare.templateName,
            lastUpdated: departmentStatuses.length > 0 ? departmentStatuses[0].modifiedAt : null,
            isSubmitAllVisible: !result.isSubmittedAlready,
            departments: departmentStatuses
        };
        return questionnaireHeader;
    }

    /**
     * Deletes all previous questionnaire answers for a department before creating new answers.
     *
     * @param {Request} req - The request object containing the questionnaire answers.
     */
    public async onBeforeQuestionnaireResultsCreate(req: Request) {
        const { data } = req;
        const { QuestionnaireAnswers, Certificates } = cds.entities("opal.esourcing");

        // Check if data is an object, if yes look for certificate property is not null
        if (Array.isArray(data)) {
            // Get unique department IDs from the data
            const dataArray = data as QuestionnaireAnswer[];
            const uniqueDepartmentIds = [
                ...new Set(
                    dataArray
                        .filter((item: QuestionnaireAnswer) => item.isSubmit !== null || item.isSubmitAll === true)
                        .map((item: QuestionnaireAnswer) => item.departmentId)
                )
            ];
            const questionnaireResultsId = dataArray[0].questionnaireResults_ID;
            // Delete all previous records of the same department id records. So it will insert new records
            for (const departmentId of uniqueDepartmentIds) {
                await DELETE.from(QuestionnaireAnswers).where({ departmentId: departmentId, questionnaireResults_ID: questionnaireResultsId });
            }
            //Lopp through the data and delete the certificate if it is not null
            for (const item of dataArray) {
                if (item.certificate !== undefined && item.certificate !== null) {
                    await DELETE.from(Certificates).where({ ID: item.certificate?.ID });
                }
            }
        } else {
            //Delete only yhe questionnaire answers for the department
            await DELETE.from(QuestionnaireAnswers).where({ ID: data.ID });

            //Check if data contains certificate property and if yes delete the certificate entry as well
            if (data.certificate !== null) {
                await DELETE.from(Certificates).where({ ID: data.certificate.ID });
            }
        }
    }

    /**
     * Retrieves the answers for a questionnaire based on the provided results ID.
     *
     * @param {string} resultsId - The ID of the questionnaire results to retrieve the answers for.
     * @throws {Error} If the results ID is not provided.
     * @throws {Error} If no results are found for the provided results ID.
     */
    public async onQuestionnaireAnswersCreate(req: Request) {
        // Check if it is submitting for the first time
        const { data } = req;
        if (!Array.isArray(data)) return;
        const resultsId = data[0].questionnaireResults_ID;
        if (!resultsId) {
            throw new Error(await I18n.getTextfromi18n("NO_RESULTS_ID"));
        }
        const db = await cds.connect.to("db");
        const { QuestionnaireResults, QuestionnaireDepartmentStatus, VendorQuestionnaire, Vendors } = db.entities("opal.esourcing");

        //Get Vendor Questionnaire from Questionnaire Results
        try {
            const questionnaireResults: QuestionnaireResult = await SELECT.one.from(QuestionnaireResults).where({ ID: resultsId });

            //Get Vendor Questionnaire from Questionnaire Results
            const vendorQuestionnaire: VendorQuestionnaire = await SELECT.one
                .from(VendorQuestionnaire)
                .where({ ID: questionnaireResults.vendorQuestionnaire_ID });

            //Get Vendor from Vendor Questionnaire
            const vendor: Vendor = await SELECT.one.from(Vendors).where({ ID: vendorQuestionnaire.vendor_ID });
            //Find all the department Ids from the data
            const uniqueDepartmentIds = [
                ...new Set(
                    data
                        .filter((item: QuestionnaireAnswer) => item.isSubmit !== null || item.isSubmitAll === true)
                        .map((item: QuestionnaireAnswer) => item.departmentId)
                )
            ];

            // Find the value if item.isSubmit

            if (data.length > 0 && data[0].isSubmitAll === true) {
                await this.questionnaireSubmitAll(resultsId, vendorQuestionnaire, uniqueDepartmentIds as string[]);
                //Send email to the approvers
                if (vendor?.ID) this.emailService.sendQuestionnaireSubmissionEmail(vendor?.ID, vendor?.name, resultsId, "All");
            } else {
                // Get all the records with isSubmit is not null from data
                const toUpdateDeptRecords = data.filter((item: QuestionnaireAnswer) => item.isSubmit !== null);

                if (toUpdateDeptRecords.length > 0) {
                    // Assuming UI will send only one department data at a time
                    // Update department status
                    const status = toUpdateDeptRecords[0].isSubmit === true ? PrequalificationStatus.PendingApproval : PrequalificationStatus.Draft;
                    await UPDATE(QuestionnaireDepartmentStatus)
                        .where({
                            questionnaireResults_ID: resultsId,
                            departmentId: data[0].departmentId as string
                        })
                        .set({ status: status });
                    //Send email to the approvers
                    if (toUpdateDeptRecords[0].isSubmit === true && vendor?.ID)
                        this.emailService.sendQuestionnaireSubmissionEmail(vendor?.ID, vendor?.name, resultsId, data[0].departmentId);
                }
            }
            // Update the status of the vendor questionnaire
            this.updateVendorQuestionnaireStatus(vendorQuestionnaire.ID as string, resultsId);

            // Update the status of certificates
            for (const item of data) {
                if (item.certificate !== undefined && item.certificate !== null) {
                    if (item.certificate.expiryDate && new Date(item.certificate.expiryDate) < new Date()) {
                        item.certificate.status = CertificationStatus.Expired;
                    } else if (
                        item.certificate.expiryDate &&
                        new Date(item.certificate.expiryDate) < new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
                    ) {
                        item.certificate.status = CertificationStatus.Expiring;
                    } else {
                        item.certificate.status = CertificationStatus.Active;
                    }
                }
            }
        } catch (error) {
            const err = error as MyError;
            logger.error(err.response.data.detail);
            throw new Error(await I18n.getTextfromi18n("ERROR_VENDOR_QUESTIONNAIRE"));
        }
    }

    /**
     * Handles the logic to be executed before creating a scoring entry.
     *
     * This function deletes existing questionnaire department scores and questionnaire scores
     * for the given department ID(s) to ensure that new records can be inserted without conflicts.
     *
     * @param req - The request object containing the data to be processed.
     * @param req.data - The data to be processed, which can be an array of department scores or a single department score.
     *
     * @returns {Promise<void>} A promise that resolves when the operation is complete.
     */
    public async onBeforeScoringCreate(req: Request) {
        const { data } = req;
        const { QuestionnaireDepartmentScores, QuestionnaireScores } = cds.entities("opal.esourcing");

        // Check if data is an object, if yes look for certificate property is not null
        if (Array.isArray(data)) {
            // Get unique department IDs from the data
            const dataArray = data as QuestionnaireDepartmentScore[];
            // Delete all previous records of the same department id records. So it will insert new records
            for (const departmentScore of dataArray) {
                await DELETE.from(QuestionnaireDepartmentScores).where({
                    ID: departmentScore.ID
                });
                await DELETE.from(QuestionnaireScores).where({
                    department_ID: departmentScore.ID
                });
            }
        } else {
            //Delete only yhe questionnaire department scores for the department
            await DELETE.from(QuestionnaireDepartmentScores).where({ ID: data.ID });

            //Delete only yhe questionnaire  scores for the department
            await DELETE.from(QuestionnaireScores).where({ department_ID: data.ID });
        }
    }

    /**
     * Method to check what  actons are allowed.
     * @param jwt -m  User token req.user.tokenInfo
     * @returns Promise<VendorManagementPermissions>
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async getVendorManagementPermissions(jwt: any): Promise<VendorManagementPermissions> {
        const clientId = jwt.clientId?.replace("sb-", "");
        const userScopes: string[] = jwt.scopes;
        const isVendorCreationAllowed =
            userScopes.includes(`${clientId}.${XSSCOPES.VENDOR_MANAGER}`) || userScopes.includes(`${clientId}.${XSSCOPES.VENDOR_COORDINATOR}`);
        const approveAllowed = userScopes.includes(`${clientId}.${XSSCOPES.VENDOR_MANAGER}`);
        const isHealthApprover = userScopes.includes(`${clientId}.${XSSCOPES.HEALTH_SAFETY_APPROVER}`);
        const isEnvironmentalApprover = userScopes.includes(`${clientId}.${XSSCOPES.ENVIRONMENT_APPROVER}`);
        const isProcurementApprover = userScopes.includes(`${clientId}.${XSSCOPES.PROCUEMENT_APPROVER}`);
        return {
            healthAndSafetyApproveAllowed: isHealthApprover,
            environmentalApproveAllowed: isEnvironmentalApprover,
            procurementApproveAllowed: isProcurementApprover,
            allApproveAllowed: approveAllowed,
            vendorCreationAllowed: isVendorCreationAllowed,
            inviteToQuestionnaireAllowed: isVendorCreationAllowed
        };
    }
    /**
     * Method to check what contract actons are allowed.
     * @param jwt -m  User token req.user.tokenInfo
     *  @param departmentId - The ID of the department performing the action.
     * @returns Promise<boolean>
     * @throws Will throw an error if the actionType is invalid.
     * @returns Promise<boolean>
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async checkQuestionnaireActionPermissions(jwt: any, departmentId: string): Promise<boolean> {
        const clientId = jwt.clientId?.replace("sb-", "");
        const userScopes: string[] = jwt.scopes;
        switch (departmentId) {
            case QuestionnaireDepartments.HEALTH_SAFETY:
                return (
                    userScopes.includes(`${clientId}.${XSSCOPES.VENDOR_MANAGER}`) ||
                    userScopes.includes(`${clientId}.${XSSCOPES.HEALTH_SAFETY_APPROVER}`)
                );
            case QuestionnaireDepartments.ENVIRONMENT:
                return (
                    userScopes.includes(`${clientId}.${XSSCOPES.VENDOR_MANAGER}`) ||
                    userScopes.includes(`${clientId}.${XSSCOPES.ENVIRONMENT_APPROVER}`)
                );
            case QuestionnaireDepartments.PROCUREMENT:
                return (
                    userScopes.includes(`${clientId}.${XSSCOPES.VENDOR_MANAGER}`) || userScopes.includes(`${clientId}.${XSSCOPES.CONTRACT_APPROVER}`)
                );
            default:
                return false;
        }
    }

    /**
     * Handles various actions on a questionnaire such as Approve, Reject, and RFI (Request for Information).
     *
     * @param resultsId - The ID of the questionnaire results.
     * @param departmentId - The ID of the department performing the action.
     * @param actionType - The type of action to be performed (Approve, Reject, RFI).
     * @param comment - The comment associated with the action.
     * @param loggedInUserID - The ID of the user performing the action.
     *
     * @returns A promise that resolves to a string message indicating the result of the action.
     *
     * @throws Will throw an error if the actionType is invalid.
     */
    public async questionnaireActions(
        resultsId: string,
        departmentId: string,
        actionType: string,
        comment: string,
        loggedInUserID: string
    ): Promise<string> {
        // Check scope for the user

        const { VendorQuestionnaire, QuestionnaireResults, QuestionnaireDepartmentStatus, QuestionnaireComments, Vendors } =
            cds.entities("opal.esourcing");
        const questionnaireResults: QuestionnaireResult = await SELECT.one.from(QuestionnaireResults).where({ ID: resultsId });
        //Get Vendor Questionnaire from Questionnaire Results
        const vendorQuestionnaire: VendorQuestionnaire = await SELECT.one
            .from(VendorQuestionnaire)
            .where({ ID: questionnaireResults.vendorQuestionnaire_ID });
        //Get Vendor from Vendor Questionnaire
        const vendor: Vendor = await SELECT.one.from(Vendors).where({ ID: vendorQuestionnaire.vendor_ID });
        switch (actionType) {
            case QuestionnaireActions.Approve:
                await UPDATE(QuestionnaireDepartmentStatus)
                    .where({
                        questionnaireResults_ID: resultsId,
                        departmentId: departmentId
                    })
                    .set({ status: PrequalificationStatus.Approved });
                break;
            case QuestionnaireActions.Reject:
                await UPDATE(QuestionnaireDepartmentStatus)
                    .where({
                        questionnaireResults_ID: resultsId,
                        departmentId: departmentId
                    })
                    .set({ status: PrequalificationStatus.Rejected });
                //If any department is rejected then update the vendor questionnaire status to Rejected
                await UPDATE(VendorQuestionnaire).byKey(vendorQuestionnaire.ID).set({ status: PrequalificationStatus.Rejected });
                //send email to the vendor users
                await this.emailService.sendQuestionnaireRejectionEmail(vendorQuestionnaire.vendor_ID as string, vendor.name, resultsId);
                break;
            case QuestionnaireActions.RFIAction:
                await UPDATE(QuestionnaireDepartmentStatus)
                    .where({
                        questionnaireResults_ID: resultsId,
                        departmentId: departmentId
                    })
                    .set({ status: DepartmentStatuses.RFI });
                //Send email to the vendor users
                await this.emailService.sendRFIEmailToVendorUsers(comment, vendorQuestionnaire.vendor_ID as string, resultsId);
                //If any department is RFI then update the vendor questionnaire status to PendingApproval
                await UPDATE(VendorQuestionnaire).byKey(vendorQuestionnaire.ID).set({ status: PrequalificationStatus.PendingApproval });
                break;
            default:
                throw new Error(await I18n.getTextfromi18n("QUESTIONNAIRE_INVALID_ACTION"));
        }
        if (comment.trim() !== "") {
            //Update questionnaire comments
            const comments: QuestionnaireComment = {
                ID: randomUUID(),
                comment: comment,
                departmentId: departmentId,
                questionnaireResults_ID: resultsId,
                createdBy: loggedInUserID,
                modifiedBy: loggedInUserID
            };
            await INSERT.into(QuestionnaireComments).entries(comments);
        }

        //Check all the department status and if all are approved then update the vendor questionnaire status to Prequalified
        const departmentStatus: QuestionnaireDepartmentStatu[] = await SELECT.from(QuestionnaireDepartmentStatus).where({
            questionnaireResults_ID: resultsId
        });
        // Get all the department status
        const isAllApproved = departmentStatus.every((deptStatus) => deptStatus.status === PrequalificationStatus.Approved);
        if (isAllApproved) {
            await UPDATE(VendorQuestionnaire)
                .byKey(vendorQuestionnaire.ID)
                .set({
                    status: PrequalificationStatus.Prequalified,
                    effectiveDate: new Date(),
                    expirationDate: new Date(new Date().setFullYear(new Date().getFullYear() + 3))
                });

            //Send email to the vendor users
            await this.emailService.sendQuestionnaireApprovalEmail(vendorQuestionnaire.vendor_ID as string, vendor.name);
        }
        return await I18n.getTextfromi18n("QUESTIONNAIRE_ACTION_UPDATE_MESSAGE");
    }

    /**
     * Handles daily tasks for vendor management.
     */
    public async handleDailyTasks() {
        await this.markCertificateAsExpired();
        await this.markCertificateAsExpiring();
        await this.deleteVendorQuestionnaires();
        await this.markVendorQuestionnaireAsExpired();
        await this.markVendorQuestionnaireAsExpiring();
    }
    /**
     * Mark Vendor Questionnaire as Expired
     */
    public async markVendorQuestionnaireAsExpired() {
        const { VendorQuestionnaire } = cds.entities("opal.esourcing");
        const today = new Date();

        const emailQuery = SELECT.from(VendorQuestionnaire).where({
            expirationDate: { "<": moment(today).format("YYYY-MM-DD") },
            status: { "!=": PrequalificationStatus.Expired }
        });
        const vendorQuestionnaires = await cds.run(emailQuery);
        const query = SELECT.from(VendorQuestionnaire).where({
            expirationDate: { "<": moment(today).format("YYYY-MM-DD") },
            status: { "!=": PrequalificationStatus.Expired }
        });
        const expiredVendorQuestionnaires = await cds.run(query);
        for (const expiredVendorQuestionnaire of expiredVendorQuestionnaires) {
            await this.saveVendorQuestionnaire(expiredVendorQuestionnaire.ID, { status: PrequalificationStatus.Expired });
        }
        this.sendQuestionnaireExpiredNotification(vendorQuestionnaires);
    }
    /**
     * Mark Vendor Questionnaire as Expiring
     */
    public async markVendorQuestionnaireAsExpiring() {
        const { VendorQuestionnaire } = cds.entities("opal.esourcing");

        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 14);
        const query = SELECT.from(VendorQuestionnaire).where({
            expirationDate: { "<": moment(futureDate).format("YYYY-MM-DD") },
            status: { "!=": PrequalificationStatus.Expired }
        });
        const vendorQuestionnaires = await cds.run(query);
        const filteredQuestionnaires = vendorQuestionnaires.filter((vendorQuestionnaire: VendorQuestionnaire) => {
            return vendorQuestionnaire.status !== PrequalificationStatus.Expiring;
        });

        for (const expiredVendorQuestionnaire of filteredQuestionnaires) {
            await this.saveVendorQuestionnaire(expiredVendorQuestionnaire.ID, { status: PrequalificationStatus.Expiring });
        }
        this.sendQuestionnaireExpiryNotification(filteredQuestionnaires);
    }

    /**
     * Delete Vendor Questionnaire 14 days of invitation, if not completed.
     */
    public async deleteVendorQuestionnaires() {
        const { VendorQuestionnaire } = cds.entities("opal.esourcing");
        const pastDate = new Date();
        pastDate.setDate(pastDate.getDate() - 14);

        const vendorQuestionnaires = await SELECT.from(VendorQuestionnaire).where({
            status: PrequalificationStatus.Invited,
            createdAt: { "<": pastDate }
        });

        for (const vendorQuestionnaire of vendorQuestionnaires) {
            await DELETE.from(VendorQuestionnaire).where({ ID: vendorQuestionnaire.ID });
        }
    }
    /**
     * Marks Certificate as expired if expiration date is today.
     */
    public async markCertificateAsExpired() {
        const { Certificates } = cds.entities("opal.esourcing");
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(0, 0, 0, 0);
        const query = SELECT.from(Certificates).where({ expiryDate: moment(yesterday).format("YYYY-MM-DD") });
        const certificates = await cds.run(query);
        for (const certificate of certificates) {
            await this.saveCertificate(certificate.ID, { status: CertificationStatus.Expired });
        }
        this.sendCertificateExpiryNotification(certificates);
    }
    /**
     * Update the certificate status.
     * @param certificates
     */
    public async markCertificateAsExpiring() {
        const { Certificates } = cds.entities("opal.esourcing");
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 14);
        const query = SELECT.from(Certificates).where({ expiryDate: moment(futureDate).format("YYYY-MM-DD") });
        const certificates = await cds.run(query);
        for (const certificate of certificates) {
            await this.saveCertificate(certificate.ID, { status: CertificationStatus.Expiring });
        }
    }

    /**
     * Converts the filter conditions by modifying specific values based on reference values.
     *
     * @param where - An array of filter conditions.
     * @returns The modified array of filter conditions.
     *
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public convertFilter(where: any) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const processExpression = (expression: any) => {
            for (let i = 0; i < expression.length; i++) {
                if (expression[i].xpr) {
                    processExpression(expression[i].xpr);
                } else if (expression[i].ref && Object.values(CalculatedVendorStatus).includes(expression[i].ref[0])) {
                    expression[i + 2].val = "";
                }
            }
        };

        if (Array.isArray(where)) {
            processExpression(where);
        } else if (where.xpr) {
            processExpression(where.xpr);
        } else {
            processExpression(where);
        }

        return where;
    }

    /** PRIVATE METHODS */

    /**
     * Appends the certificate status to a vendor object.
     * @param vendor The vendor to update.
     * @returns The updated vendor object.
     */
    private async appendStatuses(vendor: VendorOverview) {
        const prequalificationStatus = await this.determinePrequalificationStatus(vendor);
        vendor.preQualificationStatus = prequalificationStatus ?? PrequalificationStatus.NotInvited; // Provide a default value in case of null or undefined
        const contractStatus = await this.determineContractStatus(vendor);
        const contractStatusText = contractStatus && (await SELECT.one(ContractStatusVH).where({ code: contractStatus }));
        vendor.contractStatus = contractStatusText?.description ?? "";
        const certificateStatus = await this.determineCertificateStatus(vendor);
        vendor.certificateStatus = certificateStatus ?? "No Certificates"; // Provide a default value in case of null or undefined
        return vendor;
    }
    /**
     * Determines the prequalification status based on the vendor's questionnaires.
     * @param vendor The vendor whose questionnaires are to be checked.
     * @returns The status of the questionnaires.
     */
    private async determinePrequalificationStatus(vendor: VendorOverview) {
        if (vendor.isActive === false) {
            return PrequalificationStatus.Disabled;
        }
        const vendorQuestionnaires = await SELECT.from(VendorQuestionnaire).where({ vendor_ID: vendor.ID });
        if (vendorQuestionnaires.length > 0) {
            const lowestStatus = vendorQuestionnaires.reduce((min, questionnaire) => {
                const currentPriority = this.getPrequalificationStatusPriority(questionnaire.status);
                const minPriority = this.getPrequalificationStatusPriority(min.status);
                return currentPriority < minPriority ? questionnaire : min;
            }, vendorQuestionnaires[0]);
            return lowestStatus.status;
        } else {
            return PrequalificationStatus.NotInvited; // or some default value
        }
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
                const currentPriority = this.getContractStatusPriority(contract.status_code);
                const minPriority = this.getContractStatusPriority(min.status_code);
                return currentPriority < minPriority ? contract : min;
            }, contracts[0]);
            return lowestStatus.status_code;
        } else {
            return "No Contracts"; // or some default value
        }
    }
    /**
     * Determines the certificate status based on the vendor's certificates.
     * @param vendor The vendor whose certificates are to be checked.
     * @returns The status of the certificates.
     */
    private async determineCertificateStatus(vendor: VendorOverview) {
        const certificates = await SELECT.from(Certificates).where({ vendor_ID: vendor.ID });
        const results = await this.filterCertiticates(certificates);
        if (results.length > 0) {
            // Assuming a function `statusToPriority` maps statuses to numeric values where lower means more critical
            const lowestStatus = results.reduce((min, certificate) => {
                const currentPriority = this.getCertificateStatusPriority(certificate.status);
                const minPriority = this.getCertificateStatusPriority(min.status);
                return currentPriority < minPriority ? certificate : min;
            }, results[0]);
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
        return ContractStatusPriorities[status as keyof typeof ContractStatusPriorities] ?? ContractStatusPriorities["NO_CONTRACTS"];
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

    /**
     *  Validates if the same template is already in Prequlified status for the same vendor
     * @param vendorId
     * @param templateId
     */
    private async validateQuestionnaireTemplate(vendorId: string, templateId: string) {
        //  Also check if the same template is already in Prequlified status for the same vendor
        const { VendorQuestionnaire } = cds.entities("opal.esourcing");
        const vendorQuestionnaires: VendorQuestionnaire[] = await SELECT.from(VendorQuestionnaire).where({ vendor_ID: vendorId });
        if (vendorQuestionnaires && vendorQuestionnaires.length > 0) {
            for (const questionnaire of vendorQuestionnaires) {
                const questionnaireStatus: string = questionnaire.status ? questionnaire.status : "None";
                if (
                    questionnaire.templateId === templateId &&
                    this.getPrequalificationStatusPriority(questionnaireStatus) >
                        this.getPrequalificationStatusPriority(PrequalificationStatus.Expiring)
                ) {
                    return false;
                } else {
                    return true;
                }
            }
        } else {
            return true;
        }
    }
    /**
     * Submits all the departments for the vendor questionnaire.
     * @param resultsId
     * @param vendorQuestionnaire
     * @param uniqueDepartmentIds
     */
    private async questionnaireSubmitAll(resultsId: string, vendorQuestionnaire: VendorQuestionnaire, uniqueDepartmentIds: string[]) {
        const { QuestionnaireResults, QuestionnaireDepartmentStatus } = cds.entities("opal.esourcing");

        //Update the isSubmittedAlready flag to true
        await UPDATE(QuestionnaireResults).byKey(resultsId).set({ isSubmittedAlready: true });

        // Update the status of the vendor questionnaire
        await UPDATE(VendorQuestionnaire).byKey(vendorQuestionnaire.ID).set({ status: PrequalificationStatus.PendingApproval });

        // Update department status to Pending Approval
        await Promise.all(
            uniqueDepartmentIds.map(async (departmentId) => {
                await UPDATE(QuestionnaireDepartmentStatus)
                    .where({
                        questionnaireResults_ID: resultsId,
                        departmentId: departmentId
                    })
                    .set({ status: PrequalificationStatus.PendingApproval });
            })
        );
    }
    /**
     * Updates the status of a vendor questionnaire based on the lowest priority status
     * among all associated department statuses.
     *
     * @param vendorQuestionnaireId - The unique identifier of the vendor questionnaire to update.
     * @param resultsId - The unique identifier of the questionnaire results used to fetch department statuses.
     * @returns A promise that resolves when the vendor questionnaire status is successfully updated.
     *
     * @throws Will throw an error if the department statuses cannot be retrieved or if the update operation fails.
     */
    private async updateVendorQuestionnaireStatus(vendorQuestionnaireId: string, resultsId: string) {
        const { QuestionnaireDepartmentStatus } = cds.entities("opal.esourcing");
        // Get all the department status and find status based on status priority
        const departmentStatus: QuestionnaireDepartmentStatu[] = await SELECT.from(QuestionnaireDepartmentStatus).where({
            questionnaireResults_ID: resultsId
        });

        const lowestPriority = departmentStatus.reduce((min, department) => {
            const currentPriority = this.getPrequalificationStatusPriority(department.status);
            const minPriority = this.getPrequalificationStatusPriority(min.status);
            return currentPriority < minPriority ? department : min;
        }, departmentStatus[0]);

        await UPDATE(VendorQuestionnaire).byKey(vendorQuestionnaireId).set({ status: lowestPriority.status });
    }
    /**
     *
     * @param vendorId
     * @param templateId
     * @param templateName
     * Create entries for the questionnaire
     * 1. Create entry in VendorQuestionnaire
     * 2. Create entry in QuestionnaireResults
     * 3. Create entry in QuestionnaireAnswers
     */
    private async createEntriesForQuestionnaire(vendorId: string, templateId: string, templateName: string) {
        const {
            VendorQuestionnaire,
            QuestionnaireResults,
            QuestionnaireSections,
            QuestionnaireDepartments,
            QuestionnaireQuestions,
            QuestionnaireAnswers,
            ScoringTemplate,
            QuestionnaireDepartmentScores,
            QuestionnaireScores,
            QuestionnaireDepartmentStatus,
            QuestionnaireTemplates
        } = cds.entities("opal.esourcing");
        const template: QuestionnaireTemplate = await SELECT.one.from(QuestionnaireTemplates).where({ ID: templateId });
        const vendorQuestionnaireId = randomUUID();

        //If not already exist create entry in VendorQuestionnaire and also in QuestionnaireResults
        await INSERT.into(VendorQuestionnaire).entries({
            ID: vendorQuestionnaireId,
            vendor_ID: vendorId,
            templateId: templateId,
            version: template?.version,
            templateName: templateName,
            status: PrequalificationStatus.Invited
        });

        const resultsId = randomUUID();
        await INSERT.into(QuestionnaireResults).entries({ ID: resultsId, vendorQuestionnaire_ID: vendorQuestionnaireId, templateId: templateId });

        const questionnaireAnswers: QuestionnaireAnswer[] = [];
        //Get Questionnaire Sections
        const sections = await SELECT.from(QuestionnaireSections).where({ template_ID: templateId });

        for (const section of sections) {
            // Create Questionnaire Answers for all the questions
            const questions = await SELECT.from(QuestionnaireQuestions).where({ template_ID: templateId, sectionId: section.sectionId });
            for (const question of questions) {
                const answer: QuestionnaireAnswer = {
                    ID: randomUUID(),
                    departmentId: section.departmentId,
                    questionId: question.questionId,
                    questionnaireResults_ID: resultsId
                };
                questionnaireAnswers.push(answer);
            }
        }
        await INSERT.into(QuestionnaireAnswers).entries(questionnaireAnswers);

        //Get Questionnaire departments
        const departments = await SELECT.from(QuestionnaireDepartments).where({ template_ID: templateId, isActualDepartment: true });

        //Create QuestionnaireDepartmentStatus entries
        const departmentStatuses: QuestionnaireDepartmentStatu[] = [];
        for (const department of departments) {
            const departmentStatus: QuestionnaireDepartmentStatu = {
                departmentId: department.departmentId,
                status: PrequalificationStatus.Invited,
                questionnaireResults_ID: resultsId
            };
            departmentStatuses.push(departmentStatus);
        }
        await INSERT.into(QuestionnaireDepartmentStatus).entries(departmentStatuses);

        //Create Entries for Scoring
        const scoringTemplates: ScoringTemplate[] = await SELECT.from(ScoringTemplate);
        if (scoringTemplates.length > 0) {
            const uniqueDepartmentIds = [...new Set(scoringTemplates.map((item: ScoringTemplate) => item.departmentId))];
            const departmentScores: QuestionnaireDepartmentScore[] = [];
            for (const departmentId of uniqueDepartmentIds) {
                const departmentScore: QuestionnaireDepartmentScore = {
                    ID: randomUUID(),
                    departmentId: departmentId,
                    questionnaireResults_ID: resultsId,
                    totalScore: 0
                };
                departmentScores.push(departmentScore);
            }
            await INSERT.into(QuestionnaireDepartmentScores).entries(departmentScores);
            for (const departmentScore of departmentScores) {
                const scoringQuestions = scoringTemplates.filter((item: ScoringTemplate) => item.departmentId === departmentScore.departmentId);
                const scores: QuestionnaireScore[] = [];
                for (const scoringQuestion of scoringQuestions) {
                    const score: QuestionnaireScore = {
                        ID: randomUUID(),
                        department_ID: departmentScore.ID,
                        scoringQuestionId: scoringQuestion.scoringQuestionId,
                        scoringValue: 0
                    };
                    scores.push(score);
                }
                await INSERT.into(QuestionnaireScores).entries(scores);
            }
        }
        return resultsId;
    }
    /**
     * Saves the certificate data to the database.
     * @param certificateId The ID of the certificate to update.
     * @param certificateData The certificate data to save.
     */
    private async saveCertificate(certificateId: string, certificateData: Certificate) {
        const { Certificates } = cds.entities("opal.esourcing");
        await UPDATE(Certificates).set(certificateData).where({ ID: certificateId });
    }
    /**
     * Saves the vendor questionnaire data to the database.
     * @param vendorQuestionnaireId The ID of the vendor questionnaire to update.
     * @param vendorQuestionnaireData The vendor questionnaire data to save.
     */
    private async saveVendorQuestionnaire(vendorQuestionnaireId: string, vendorQuestionnaireData: VendorQuestionnaire) {
        const { VendorQuestionnaire } = cds.entities("opal.esourcing");
        await UPDATE(VendorQuestionnaire).set(vendorQuestionnaireData).where({ ID: vendorQuestionnaireId });
    }
    /**
     * Sends an email notification to vendors on certificate expiry.
     */
    private async sendCertificateExpiryNotification(certificates: Certificate[]) {
        const { Vendors } = cds.entities("opal.esourcing");
        for (const certificate of certificates) {
            const vendor: Vendor = await SELECT.one.from(Vendors).where({ ID: certificate.vendor_ID });
            await this.emailService.sendCertificateExpiredEmail(certificate?.vendor_ID as string, vendor.name);
        }
    }

    /**
     * Sends an email notification to vendors on Questionnire expired.
     */
    private async sendQuestionnaireExpiredNotification(vendorQuestionnaires: VendorQuestionnaire[]) {
        const { Vendors } = cds.entities("opal.esourcing");
        for (const vendorQuestionnaire of vendorQuestionnaires) {
            const vendor: Vendor = await SELECT.one.from(Vendors).where({ ID: vendorQuestionnaire.vendor_ID });
            await this.emailService.sendVendorQuestionnaireExpiredEmail(vendorQuestionnaire.vendor_ID as string, vendor.name);
        }
    }
    /**
     * Sends an email notification to vendors on Questionnire expiry.
     */
    private async sendQuestionnaireExpiryNotification(vendorQuestionnaires: VendorQuestionnaire[]) {
        const { Vendors } = cds.entities("opal.esourcing");
        for (const vendorQuestionnaire of vendorQuestionnaires) {
            const vendor: Vendor = await SELECT.one.from(Vendors).where({ ID: vendorQuestionnaire.vendor_ID });
            await this.emailService.sendVendorQuestionnaireExpiringEmail(vendorQuestionnaire.vendor_ID as string, vendor.name);
        }
    }
    /**
     * Enriches the vendor data with additional values for display purposes.
     * @param vendor The vendor to enrich.
     * @returns The enriched vendor object.
     */
    private enrichVendorData(vendor: VendorOverview) {
        vendor.sitesValues =
            vendor.sites
                ?.map((site) => site.description)
                .filter(Boolean)
                .join(", ") ?? null;
        vendor.businessUnitsValues =
            vendor.businessUnits
                ?.map((bu) => bu.description)
                .filter(Boolean)
                .join(", ") ?? null;
        vendor.regionsValues =
            vendor.regions
                ?.map((region) => region.description)
                .filter(Boolean)
                .join(", ") ?? null;
        vendor.procurementCategoriesValues =
            vendor.procurementCategories
                ?.map((category) => category.description)
                .filter(Boolean)
                .join(", ") ?? null;
        vendor.sourcingManagersValues =
            vendor.strategicSourcingManagers
                ?.map((sourcingManager) => sourcingManager.firstName + " " + sourcingManager.lastName)
                .filter(Boolean)
                .join(", ") ?? null;
        return vendor;
    }

    /**
     * Filters the certificates based on the associated questionnaire status.
     * @param certificates The certificates to filter.
     * @returns The filtered certificates.
     */
    private async filterCertiticates(certificates: Certificate[]) {
        const { QuestionnaireAnswers, VendorQuestionnaire, QuestionnaireResults } = cds.entities("opal.esourcing");
        //Remove the certificate from the list if the associated questionniare is not prequalified
        for (const certificate of certificates) {
            if (certificate.parentId_ID) {
                const questionnaireAnswer: QuestionnaireAnswer = await SELECT.one.from(QuestionnaireAnswers).where({ ID: certificate.parentId_ID });
                if (questionnaireAnswer && questionnaireAnswer.questionnaireResults_ID) {
                    const questionnaireResults: QuestionnaireResult = await SELECT.one
                        .from(QuestionnaireResults)
                        .where({ ID: questionnaireAnswer.questionnaireResults_ID });
                    if (questionnaireResults && questionnaireResults.vendorQuestionnaire_ID) {
                        const vendorQuestionnaire: VendorQuestionnaire = await SELECT.one
                            .from(VendorQuestionnaire)
                            .where({ ID: questionnaireResults.vendorQuestionnaire_ID });
                        if (vendorQuestionnaire && vendorQuestionnaire.status !== PrequalificationStatus.Prequalified) {
                            certificates = certificates.filter((cert) => cert.ID !== certificate.ID);
                        }
                    }
                }
            }
        }
        return certificates;
    }
}
