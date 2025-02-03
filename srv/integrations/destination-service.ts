import cfAxios, { AxiosResponse } from "sap-cf-axios";
import { autoInjectable } from "tsyringe";
import { DESTINATIONS } from "../literals/constants";
import { DestinationType } from "../types/common-types";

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
    private async getDestination(destinationName: string): Promise<DestinationType> {
        const axios = cfAxios(DESTINATIONS.DEST);
        const url = `/destination-configuration/v1/destinations/${destinationName}`;
        const response: AxiosResponse = await axios.get(url);
        const destinationData: DestinationType = response?.data;
        return destinationData;
    }
}
