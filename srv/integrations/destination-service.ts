import { getDestination } from "@sap-cloud-sdk/connectivity";
import { autoInjectable } from "tsyringe";
import { DESTINATIONS } from "../literals/constants";
@autoInjectable()
export class DestinationService {
    public async getGraphDestination() {
        return await this.getDestination(DESTINATIONS.MSGRAPH);
    }
    public async getSAPGatewayDestination() {
        return await this.getDestination(DESTINATIONS.SAP_GATEWAY);
    }
    public async getDMSDestination() {
        return await this.getDestination(DESTINATIONS.DMS);
    }
    public async getCAPDestination() {
        return await this.getDestination(DESTINATIONS.CAP);
    }
    private async getDestination(destinationName: string, jwt: string | undefined = undefined) {
        const destination = await getDestination({ destinationName: destinationName, jwt: jwt });
        return destination?.originalProperties;
    }
}
