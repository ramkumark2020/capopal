import cds, { Request } from "@sap/cds";
import { container } from "tsyringe";
import { GenericErrorHandler } from "../exceptions/generic-error-handler";
import { UserTypes } from "../literals/enums";
import { AttachmentService } from "../services/attachment-service";
import { UserManagementHelperService } from "../services/user-management-service";
import { VendorService } from "../services/vendor-management-service";
import { VendorPortalHelperService } from "../services/vendor-portal-service";
import { GeneralHTTPException } from "../exceptions/custom-exceptions";
import { I18n } from "../i18n/i18n";
import { UserHelperService } from "../services/user-helper-service";

export class VendorPortalService extends cds.ApplicationService {
    vendorManagementService: VendorService = container.resolve(VendorService);
    vendorPortalService: VendorPortalHelperService = container.resolve(VendorPortalHelperService);
    userManagement: UserManagementHelperService = container.resolve(UserManagementHelperService);
    userHelperService: UserHelperService = container.resolve(UserHelperService);
    attachmentService: AttachmentService = container.resolve(AttachmentService);
    init() {
        this.before("CREATE", "UsersList", async (req) => {
            const { data } = req;
            if (data.type == UserTypes.VendorUsers) {
                return await this.vendorManagementService.onBeforeUserCreate(data, req);
            }
        });
        this.on("CREATE", "UsersList", async (req, next) => {
            const { data } = req;
            const btpUser = await this.userHelperService.checkVendorUserExist(data.email);
            if (!btpUser) {
                return await next();
            }
        });
        this.after("CREATE", "UsersList", async (data) => {
            if (data && data.type == UserTypes.VendorUsers) {
                return await this.vendorManagementService.onAfterUserCreate(data);
            }
        });

        this.before("UPDATE", "UsersList", async (req) => {
            return await this.vendorManagementService.onBeforeUserUpdate(req);
        });

        this.on("READ", "Vendors", async (req, next) => {
            const results = await next();
            results.certificates = await this.vendorManagementService.enrichCertificateData(results.certificates);
            return this.vendorManagementService.addVendorsStatuses(results);
        });
        this.before("CREATE", "Certificates", async (req) => {
            const { data } = req;
            data.status = await this.vendorPortalService.beforeCertificateCreate(data);
        });

        this.after("CREATE", "Certificates", async (data) => {
            return await this.vendorPortalService.onAfterCertificateCreate(data);
        });

        this.on("READ", "VendorCertificates", async (req, next) => {
            const results = await next();
            return this.vendorManagementService.enrichCertificateData(results);
        });

        this.on("READ", "QuestionnaireHeader", async (req) => {
            return await this.vendorManagementService.getQuestionnaireHeader(req.data.resultsId);
        });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.on("READ", "Attachments", async (req: Request, next: any) => {
            return await this.attachmentService.handleAttachmentRead(req, next);
        });
        this.on("DELETE", "Attachments", async (req: Request) => {
            return await this.attachmentService.handleAttachmentDelete(req);
        });
        this.on("UPDATE", "Attachments", async (req: Request) => {
            return await this.attachmentService.handleAttachmentCreateInDMS(req);
        });

        this.before("CREATE", "QuestionnaireAnswers", async (req) => {
            return await this.vendorManagementService.onBeforeQuestionnaireResultsCreate(req);
        });

        this.on("toggleUserStatus", async (req) => {
            try {
                if (req?.data?.email === req.user.id) {
                    throw new GeneralHTTPException(await I18n.getTextfromi18n("ERR_UNAUTH_OPERATION"), 400);
                }
                return await this.userManagement.toggleUserStatus(req?.data?.email, req?.data?.activate);
            } catch (oError) {
                await GenericErrorHandler.handleError(oError, req);
            }
        });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.on("getInitialInfo", async (req: any) => {
            return await this.vendorPortalService.getInitialInfo(req.user?.id, req.user?.tokenInfo);
        });

        this.on("submitQuestionnaire", async (req) => {
            try {
                return await this.vendorPortalService.submitQuestionnaire(
                    req?.data?.resultsId,
                    req?.data?.departmentId,
                    req?.data?.isSubmit,
                    req?.data?.answers
                );
            } catch (oError) {
                await GenericErrorHandler.handleError(oError, req);
            }
        });
        return super.init();
    }
}
