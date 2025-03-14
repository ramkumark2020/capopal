import cds from "@sap/cds";
import { container } from "tsyringe";
import { ContractService } from "../services/contract-management-service";
import { UserManagementHelperService } from "../services/user-management-service";
import { VendorService } from "../services/vendor-management-service";

export class InboundIntegrationService extends cds.ApplicationService {
    vendorManagementService: VendorService = container.resolve(VendorService);
    contractService: ContractService = container.resolve(ContractService);
    userService: UserManagementHelperService = container.resolve(UserManagementHelperService);

    init() {
        this.on("updateStatusesAndSendNotification", async () => {
            await this.vendorManagementService.handleDailyTasks();
        });

        this.on("fetchIASUsers", this.userService.fetchAndUpdateIASUsers);

        this.on("fetchIASGroups", this.userService.fetchIASGroups);

        this.on("triggerDailyJob", async () => {
            //process asynchronously
            cds.spawn({}, async () => {
                await this.contractService.handleDailyTasks();
                await this.vendorManagementService.handleDailyTasks();
                await this.userService.handleDailyTasks();
            });
        });
        return super.init();
    }
}
