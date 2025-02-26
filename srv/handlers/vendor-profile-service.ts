import cds, { Request } from "@sap/cds";
import { container } from "tsyringe";
import { GenericErrorHandler } from "../exceptions/generic-error-handler";
import { UserTypes } from "../literals/enums";
import { AttachmentService } from "../services/attachment-service";
import { UserManagementHelperService } from "../services/user-management-service";
import { VendorService } from "../services/vendor-management-service";

export class VendorProfileService extends cds.ApplicationService {
    vendorManagementService: VendorService = container.resolve(VendorService);
    userService: UserManagementHelperService = container.resolve(UserManagementHelperService);
    attachmentService: AttachmentService = container.resolve(AttachmentService);
    init() {
        this.on("READ", "Vendors", async (req, next) => {
            const results = await next();
            return this.vendorManagementService.addVendorsStatuses(results);
        });

        this.before("CREATE", "UsersList", async (req) => {
            const { data } = req;
            if (data.userType == UserTypes.VendorUsers) {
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

        this.before("CREATE", "QuestionnaireAnswers", async (req) => {
            return await this.vendorManagementService.onBeforeQuestionnaireResultsCreate(req);
        });

        this.on("CREATE", "QuestionnaireAnswers", async (req, next) => {
            await this.vendorManagementService.onQuestionnaireAnswersCreate(req);
            return await next();
        });

        this.on("toggleUserStatus", async (req) => {
            try {
                return await UserManagementHelperService.toggleUserStatus(req?.data?.email, req?.data?.activate, req.user.id);
            } catch (oError) {
                await GenericErrorHandler.handleError(oError, req);
            }
        });
        return super.init();
    }
}
