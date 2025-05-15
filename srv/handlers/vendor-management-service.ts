import cds, { Request } from "@sap/cds";
import { container } from "tsyringe";
import { GenericErrorHandler } from "../exceptions/generic-error-handler";
import { DestinationService } from "../integrations/destination-service";
import { GraphService } from "../integrations/graph-service";
import { UserTypes } from "../literals/enums";
import { AttachmentService } from "../services/attachment-service";
import { UserManagementHelperService } from "../services/user-management-service";
import { VendorService } from "../services/vendor-management-service";
import { GeneralHTTPException } from "../exceptions/custom-exceptions";
import { I18n } from "../i18n/i18n";
import { UserHelperService } from "../services/user-helper-service";
import { ContractService } from "../services/contract-management-service";

export class VendorManagementService extends cds.ApplicationService {
    destService: DestinationService = container.resolve(DestinationService);
    vendorManagementService: VendorService = container.resolve(VendorService);
    userService: UserManagementHelperService = container.resolve(UserManagementHelperService);
    userHelperService: UserHelperService = container.resolve(UserHelperService);
    graphService: GraphService = container.resolve(GraphService);
    attachmentService: AttachmentService = container.resolve(AttachmentService);
    contractService: ContractService = container.resolve(ContractService);
    init() {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.on("READ", "VendorOverview", async (req: any, next) => {
            const expResults = await cds.run(req.query);
            const hasFilter = !!req.query?.SELECT?.where;
            if (hasFilter) {
                req.query.SELECT.limit.rows.val = expResults?.$count ? expResults.$count : 1000;
            }
            const results = await next();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const resultSet: any = await this.vendorManagementService.enrichVendorOverviewData(results);
            if (req.query?.SELECT?.count === true) resultSet.$count = resultSet.length;
            return resultSet;
        });

        this.on("READ", "Vendors", async (req, next) => {
            const results = await next();
            return this.vendorManagementService.addVendorsStatuses(results);
        });
        this.on("READ", "Contracts", async (req, next) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const user = req.user as any;
            const isAdminOrApprover = await this.contractService.checkLoggedInUserIsAdminOrApprover(user?.tokenInfo);
            if (!isAdminOrApprover) {
                if (req.query?.SELECT) {
                    req.query.SELECT.limit = { rows: { val: 1000 }, offset: { val: 0 } };
                }
            }
            const data = await next();
            if (isAdminOrApprover) return data;
            /** Filter the results based on the User Role and Contract confidentiality*/
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const resultSet: any = await this.contractService.filterContractsByUser(data, req.user.id);
            if (req.query?.SELECT?.count === true) resultSet.$count = resultSet.length;
            return resultSet;
        });
        this.before("CREATE", "Vendors", async (req) => {
            return await this.vendorManagementService.checkSAPVendorIdExist(req);
        });

        this.before("UPDATE", "Vendors", async (req) => {
            return await this.vendorManagementService.onBeforeVendorUpdate(req);
        });

        this.on("READ", "VendorCertificates", async (req, next) => {
            const results = await next();
            return this.vendorManagementService.enrichCertificateData(results);
        });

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
        this.before("UPDATE", "UsersList", async (req) => {
            return await this.vendorManagementService.onBeforeUserUpdate(req);
        });
        this.after("CREATE", "UsersList", async (data) => {
            if (data && data.type == UserTypes.VendorUsers) {
                return await this.vendorManagementService.onAfterUserCreate(data);
            }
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
                if (req?.data?.email === req.user.id) {
                    throw new GeneralHTTPException(await I18n.getTextfromi18n("ERR_UNAUTH_OPERATION"), 400);
                }
                return await this.userService.toggleUserStatus(req?.data?.email, req?.data?.activate);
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

        this.on("submitQuestionnaireActions", async (req: Request) => {
            try {
                // Check if the user has the required permissions
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const user = req.user as any;
                if (!(await this.vendorManagementService.checkQuestionnaireActionPermissions(user?.tokenInfo, req?.data?.departmentId))) {
                    throw new GeneralHTTPException(await I18n.getTextfromi18n("NO_AUTH_PERMISSION"), 401);
                }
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
