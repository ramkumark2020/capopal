import cds from "@sap/cds";
import { ContractService } from "srv/services/contract-management-service";
import { container } from "tsyringe";
import { UserManagementHelperService } from "../services/user-management-service";
import { VendorService } from "../services/vendor-management-service";

export class InboundIntegrationService extends cds.ApplicationService {
    vendorManagementService: VendorService = container.resolve(VendorService);
    contractService: ContractService = container.resolve(ContractService);
    userService: UserManagementHelperService = container.resolve(UserManagementHelperService);

    init() {
        this.on("updateStatusesAndSendNotification", this.vendorManagementService.updateStatusesAndSendNotification);

        this.on("fetchIASUsers", this.userService.fetchAndUpdateIASUsers);

        this.on("fetchIASGroups", this.userService.fetchIASGroups);

        this.on("triggerDailyJob", async () => {
            //process asynchronously
            cds.spawn({}, async () => {
                await this.contractService.handleDailyTasks();
            });
        });
        return super.init();
    }
}
