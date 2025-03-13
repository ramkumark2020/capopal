import cds, { Request } from "@sap/cds";
import { container } from "tsyringe";
import { GenericErrorHandler } from "../exceptions/generic-error-handler";
import { DestinationService } from "../integrations/destination-service";
import { GraphService } from "../integrations/graph-service";
import { UserTypes } from "../literals/enums";
import { AttachmentService } from "../services/attachment-service";
import { UserManagementHelperService } from "../services/user-management-service";
import { VendorService } from "../services/vendor-management-service";

export class VendorManagementService extends cds.ApplicationService {
    destService: DestinationService = container.resolve(DestinationService);
    vendorManagementService: VendorService = container.resolve(VendorService);
    userService: UserManagementHelperService = container.resolve(UserManagementHelperService);
    graphService: GraphService = container.resolve(GraphService);
    attachmentService: AttachmentService = container.resolve(AttachmentService);
    init() {
        this.on("READ", "VendorOverview", async (req, next) => {
            const results = await next();
            return this.vendorManagementService.addVendorOverviewStatuses(results);
        });

        this.on("READ", "Vendors", async (req, next) => {
            const results = await next();
            return this.vendorManagementService.addVendorsStatuses(results);
        });

        this.on("READ", "Certificates", async (req, next) => {
            const results = await next();
            return this.vendorManagementService.enrichCertificateData(results);
        });

        this.before("CREATE", "UsersList", async (req) => {
            const { data } = req;
            if (data.type == UserTypes.VendorUsers) {
                return await this.vendorManagementService.onBeforeUserCreate(data, req);
            }
        });

        this.before("UPDATE", "UsersList", async (req) => {
            return await this.vendorManagementService.onBeforeUserUpdate(req);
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

        this.on("READ", "SitesVH", async (req) => {
            const SAPGatewayService = await cds.connect.to("sap_gateway");
            return await SAPGatewayService.run(req.query);
        });

        this.on("READ", "VendorsSAPVH", async (req) => {
            const SAPGatewayService = await cds.connect.to("sap_gateway");
            return await SAPGatewayService.run(req.query);
        });

        this.before("CREATE", "QuestionnaireAnswers", async (req) => {
            return await this.vendorManagementService.onBeforeQuestionnaireResultsCreate(req);
        });

        this.on("CREATE", "QuestionnaireAnswers", async (req, next) => {
            await this.vendorManagementService.onQuestionnaireAnswersCreate(req);
            return await next();
        });

        this.before("CREATE", "QuestionnaireDepartmentScores", async (req) => {
            return await this.vendorManagementService.onBeforeScoringCreate(req);
        });

        this.on("blockVendor", async (req) => {
            try {
                return await this.vendorManagementService.blockVendor(req?.params[0]);
            } catch (oError) {
                await GenericErrorHandler.handleError(oError, req);
            }
        });

        this.on("unBlockVendor", async (req) => {
            try {
                return await this.vendorManagementService.unBlockVendor(req?.params[0]);
            } catch (oError) {
                await GenericErrorHandler.handleError(oError, req);
            }
        });

        this.on("toggleUserStatus", async (req) => {
            try {
                return await UserManagementHelperService.toggleUserStatus(req?.data?.email, req?.data?.activate, req.user.id);
            } catch (oError) {
                await GenericErrorHandler.handleError(oError, req);
            }
        });

        this.on("inviteToQuestionnaire", async (req) => {
            try {
                return await this.vendorManagementService.inviteToQuestionnaire(
                    req?.data?.emails,
                    req?.data?.templateId,
                    req?.data?.vendorId,
                    req?.data?.comments
                );
            } catch (oError) {
                await GenericErrorHandler.handleError(oError, req);
            }
        });
        this.on("getActionPermissions", async (req: Request) => {
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const user = req.user as any;
                return await this.vendorManagementService.getVendorManagementPermissions(user?.tokenInfo);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });

        this.on("submitHealthSafetyActions", async (req: Request) => {
            try {
                return await this.vendorManagementService.questionnaireActions(
                    req?.data?.resultsId,
                    req?.data?.departmentId,
                    req?.data?.action,
                    req?.data?.comment,
                    req.user.id
                );
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });
        this.on("submitProcurementActions", async (req: Request) => {
            try {
                return await this.vendorManagementService.questionnaireActions(
                    req?.data?.resultsId,
                    req?.data?.departmentId,
                    req?.data?.action,
                    req?.data?.comment,
                    req.user.id
                );
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });
        this.on("submitEnvironmentActions", async (req: Request) => {
            try {
                return await this.vendorManagementService.questionnaireActions(
                    req?.data?.resultsId,
                    req?.data?.departmentId,
                    req?.data?.action,
                    req?.data?.comment,
                    req.user.id
                );
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });
        return super.init();
    }
}
