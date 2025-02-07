import { autoInjectable, container } from "tsyringe";
import "isomorphic-fetch";
import { DestinationService } from "./destination-service";

@autoInjectable()
export class GraphService {
    destService: DestinationService = container.resolve(DestinationService);
    public async sendEmail() {
        // Retrieve destination configuration from SAP BTP destination service.
        const destination = await this.destService.getDMSDestination();

        if (!destination.authTokens || destination.authTokens.length === 0) {
            throw new Error(`No auth tokens available for destination `);
        }
    }
}
