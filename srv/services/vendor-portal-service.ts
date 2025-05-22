import cds from "@sap/cds";
import {
    UsersList,
    Certificate,
    QuestionnaireAnswer,
    QuestionnaireResult,
    VendorQuestionnaire,
    QuestionnaireDepartmentStatu
} from "#cds-models/VendorManagementService";
import { autoInjectable, container } from "tsyringe";
import { CertificationStatus, PrequalificationStatus, VendorPortalInitialInfo } from "#cds-models/opal/esourcing";
import { XSSCOPES } from "../literals/constants";
import { EmailService } from "./email-service";
import logger from "cf-nodejs-logging-support";
import { VendorService } from "./vendor-management-service";
import { I18n } from "../i18n/i18n";
import { Vendor } from "#cds-models/ContractManagementService";
import { MyError } from "../types/common-types";
import { PrequalificationStatusPriorities } from "../literals/enums";

@autoInjectable()
export class VendorPortalHelperService {
    emailService: EmailService = container.resolve(EmailService);
    vendorManagementService: VendorService = container.resolve(VendorService);
    /**
     *  Get initial info for vendor portal
     * @param email
     * @param jwt
     * @returns
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async getInitialInfo(email: string, jwt: any): Promise<VendorPortalInitialInfo | undefined | null> {
        const { UsersList } = cds.entities("opal.esourcing");
        const user: UsersList = await cds.run(SELECT.one.from(UsersList).where({ email: email }));
        const clientId = jwt.clientId?.replace("sb-", "");
        const userScopes: string[] = jwt.scopes;
        const isVendorAdmin = userScopes.includes(`${clientId}.${XSSCOPES.VENDOR_ADMIN}`);
        if (!user) {
            throw new Error("User not found");
        } else {
            return {
                vendorId: user?.vendor_ID,
                isVendorAdmin: isVendorAdmin
            };
        }
    }

    /**
     * Handles the logic to set the status of a certificate before it is created.
     *
     * @param data - The certificate object to be processed.
     *
     * The method evaluates the `expiryDate` of the certificate and assigns a status:
     * - If the `expiryDate` is in the past, the status is set to `CertificationStatus.Expired`.
     * - If the `expiryDate` is within the next 14 days, the status is set to `CertificationStatus.Expiring`.
     * - Otherwise, the status is set to `CertificationStatus.Active`.
     */
    public async beforeCertificateCreate(data: Certificate): Promise<string> {
        if (data) {
            if (data.expiryDate && new Date(data.expiryDate) < new Date()) {
                return CertificationStatus.Expired;
            } else if (data.expiryDate && new Date(data.expiryDate) < new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)) {
                return CertificationStatus.Expiring;
            } else {
                return CertificationStatus.Active;
            }
        }
        return "";
    }
    /**
     *  Send email to vendor when certificate is created
     * @param data
     */
    public async onAfterCertificateCreate(data: Certificate): Promise<void> {
        const { Vendors } = cds.entities("opal.esourcing");
        const vendor = await cds.run(SELECT.one.from(Vendors).where({ ID: data.vendor_ID }));
        if (!vendor) {
            throw new Error("Vendor not found");
        }
        this.vendorManagementService.setVendorCertificateStatus(vendor);
        this.emailService.sendVendorCertificateSubmittedEmail(vendor.ID as string, vendor.name as string);
    }

    /**
     * Submits a questionnaire by processing the provided answers, updating the database,
     * and optionally sending an email notification to approvers.
     *
     * @param resultsId - The unique identifier for the questionnaire results.
     * @param departmentId - The department identifier. Use "All" to target all departments.
     * @param isSubmit - A boolean indicating whether the questionnaire is being submitted or saved as a draft.
     * @param answers - An array of questionnaire answers to be processed and inserted into the database.
     *
     * @returns A promise that resolves to a string message indicating the result of the operation.
     *
     * @throws Will throw an error if the `resultsId` is not provided or if there is an issue with processing the vendor questionnaire.
     */
    public async submitQuestionnaire(resultsId: string, departmentId: string, isSubmit: boolean, answers: QuestionnaireAnswer[]): Promise<string> {
        const { QuestionnaireAnswers, Certificates, QuestionnaireDepartmentStatus } = cds.entities("opal.esourcing");
        const questionnaireResultsId = resultsId;

        if (departmentId == "All") {
            await DELETE.from(QuestionnaireAnswers).where({ questionnaireResults_ID: questionnaireResultsId });
        } else {
            await DELETE.from(QuestionnaireAnswers).where({ questionnaireResults_ID: questionnaireResultsId, departmentId: departmentId });
        }
        //Lopp through the data and delete the certificate if it is not null
        for (const item of answers) {
            if (item.certificate !== undefined && item.certificate !== null) {
                await DELETE.from(Certificates).where({ ID: item.certificate?.ID });
                item.certificate.status = await this.getCertificateStatus(item.certificate);
            }
        }

        if (!resultsId) {
            throw new Error(await I18n.getTextfromi18n("NO_RESULTS_ID"));
        }
        const db = await cds.connect.to("db");
        const { QuestionnaireResults, VendorQuestionnaire, Vendors } = db.entities("opal.esourcing");

        //Get Vendor Questionnaire from Questionnaire Results
        try {
            const questionnaireResults: QuestionnaireResult = await SELECT.one.from(QuestionnaireResults).where({ ID: resultsId });

            //Get Vendor Questionnaire from Questionnaire Results
            const vendorQuestionnaire: VendorQuestionnaire = await SELECT.one
                .from(VendorQuestionnaire)
                .where({ ID: questionnaireResults.vendorQuestionnaire_ID });

            //Get Vendor from Vendor Questionnaire
            const vendor: Vendor = await SELECT.one.from(Vendors).where({ ID: vendorQuestionnaire.vendor_ID });

            if (isSubmit) {
                await this.questionnaireSubmit(resultsId, vendorQuestionnaire, departmentId);
                //Send email to the approvers
                if (vendor?.ID) this.emailService.sendQuestionnaireSubmissionEmail(vendor?.ID, vendor?.name, resultsId, departmentId);
            } else {
                await UPDATE(QuestionnaireDepartmentStatus)
                    .where(
                        departmentId == "All"
                            ? { questionnaireResults_ID: resultsId }
                            : { questionnaireResults_ID: resultsId, departmentId: departmentId }
                    )
                    .set({
                        status: PrequalificationStatus.Draft
                    });
            }
            // Update the status of the vendor questionnaire
            this.updateVendorQuestionnaireStatus(vendorQuestionnaire.ID as string, resultsId);

            //Insert Questionnaire Answers data
            for (const answer of answers) {
                await INSERT.into(QuestionnaireAnswers).entries(answer);
            }
            return I18n.getTextfromi18n("QUESTIONNAIRE_SUBMITTED");
        } catch (error) {
            const err = error as MyError;
            logger.error(err.message);
            throw new Error(await I18n.getTextfromi18n("ERROR_VENDOR_QUESTIONNAIRE"));
        }
    }

    /** PRIVATE METHODS */

    /**
     * Submits all the departments for the vendor questionnaire.
     * @param resultsId
     * @param vendorQuestionnaire
     * @param uniqueDepartmentIds
     */
    private async questionnaireSubmit(resultsId: string, vendorQuestionnaire: VendorQuestionnaire, departmentId: string) {
        const { QuestionnaireResults, QuestionnaireDepartmentStatus } = cds.entities("opal.esourcing");

        //Update the isSubmittedAlready flag to true
        await UPDATE(QuestionnaireResults).byKey(resultsId).set({ isSubmittedAlready: true });

        // Update the status of the vendor questionnaire
        await UPDATE(VendorQuestionnaire).byKey(vendorQuestionnaire.ID).set({ status: PrequalificationStatus.PendingApproval });

        if (departmentId == "All") {
            await UPDATE(QuestionnaireDepartmentStatus)
                .where({
                    questionnaireResults_ID: resultsId
                })
                .set({ status: PrequalificationStatus.PendingApproval });
        } else {
            await UPDATE(QuestionnaireDepartmentStatus)
                .where({
                    questionnaireResults_ID: resultsId,
                    departmentId: departmentId
                })
                .set({ status: PrequalificationStatus.PendingApproval });
        }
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
     * Retrieves the priority of a given prequalification status.
     *
     * @param status - The prequalification status as a string. It can be undefined or null.
     * @returns The priority of the given prequalification status. If the status is not found, returns the priority for 'None'.
     */
    private getPrequalificationStatusPriority(status: string | undefined | null): number {
        return PrequalificationStatusPriorities[status as keyof typeof PrequalificationStatusPriorities] ?? PrequalificationStatusPriorities.None;
    }

    /**
     * Determines the certification status of a given certificate based on its expiry date.
     *
     * @param certificate - The certificate object containing the expiry date.
     * @returns {CertificationStatus} - The status of the certificate:
     * - `CertificationStatus.Expired` if the certificate has already expired.
     * - `CertificationStatus.Expiring` if the certificate is set to expire within the next 14 days.
     * - `CertificationStatus.Active` if the certificate is neither expired nor expiring soon.
     */
    private async getCertificateStatus(certificate: Certificate) {
        if (certificate.expiryDate && new Date(certificate.expiryDate) < new Date()) {
            return CertificationStatus.Expired;
        } else if (certificate.expiryDate && new Date(certificate.expiryDate) < new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)) {
            return CertificationStatus.Expiring;
        } else {
            return CertificationStatus.Active;
        }
    }
}
