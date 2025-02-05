import cds from "@sap/cds";
import { container } from "tsyringe";
import { DestinationService } from "../integrations/destination-service";
import { VendorService } from "../services/vendor-management-service";
import { GenericErrorHandler } from "../exceptions/generic-error-handler";

export class VendorManagementService extends cds.ApplicationService {
    destService: DestinationService = container.resolve(DestinationService);
    vendorManagementService: VendorService = container.resolve(VendorService);
    init() {
        this.on("READ", "VendorOverview", async (req, next) => {
            const results = await next();
            return this.vendorManagementService.addVendorOverviewStatuses(results);
        });

        this.before("CREATE", "Attachments", async (req) => {
            return await this.vendorManagementService.checkFileBeforeUpload(req);
        });

        this.on("UPDATE", "Attachments", async (req) => {
            return await this.vendorManagementService.createAttachment(req);
        });

        this.on("READ", "Attachments", async (req, next) => {
            if (!req.data.ID) return await next();
            return await this.vendorManagementService.readAttachment(req);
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

        this.on("updateStatusesAndSendNotification", this.vendorManagementService.updateStatusesAndSendNotification);

        this.on("fetchIASUsers", this.vendorManagementService.fetchAndUpdateIASUsers);
        return super.init();
    }
}
