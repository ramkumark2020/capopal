import { Vendors } from "#cds-models/VendorManagementService";
import cds from "@sap/cds";
import logger from "cf-nodejs-logging-support";
import { container } from "tsyringe";
import { DestinationService } from "../integrations/destination-service";

export class VendorManagementService extends cds.ApplicationService {
    destService: DestinationService = container.resolve(DestinationService);

    init() {
        this.before("READ", Vendors, async () => {
            // const sapGatewayDest = await this.destService.getSAPGatewayDestination();
            logger.info("test");
        });

        return super.init();
    }
}
