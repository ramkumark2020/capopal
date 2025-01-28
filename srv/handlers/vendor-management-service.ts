import cds from "@sap/cds";
import { container } from "tsyringe";
import { DestinationService } from "../integrations/destination-service";
import { VendorManagementHelper } from "../services/vendor-management-helper";

export class VendorManagementService extends cds.ApplicationService {
    destService: DestinationService = container.resolve(DestinationService);
    vendorManagementHelper: VendorManagementHelper = container.resolve(VendorManagementHelper);
    init() {
        // this.on("READ", "VendorOverview", async (req,next) => {
        //     const results = await next();
        //     return this.vendorManagementHelper.addVendorOverviewStatuses(results);
        // });

        this.before("CREATE", "Attachments", async (req) => {
            return await this.vendorManagementHelper.checkFileBeforeUpload(req);
        });

        this.on("UPDATE", "Attachments", async (req) => {
            return await this.vendorManagementHelper.createAttachment(req);
        });

        this.on("READ", "Attachments", async (req, next) => {
            if (!req.data.ID) return await next();
            return await this.vendorManagementHelper.readAttachment(req);
        });
        this.on("updateStatusesAndSendNotification", this.vendorManagementHelper.updateStatusesAndSendNotification);
        return super.init();
    }
}
