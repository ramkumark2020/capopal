import { Destination, getDestination } from "@sap-cloud-sdk/connectivity";
import { encodeAllParameters, executeHttpRequest } from "@sap-cloud-sdk/http-client";
import axios from "axios";
export default class BTPUtils {
    public static async readDestinationProperties(cfDestinationName: string) {
        const oDestination = await getDestination({
            destinationName: cfDestinationName,
            useCache: false
        });
        if (oDestination?.originalProperties) {
            return oDestination.originalProperties.destinationConfiguration;
        }
        throw new Error("Destination or its properties are not available");
    }

    public static async getCFDestination(cfDestinationName: string): Promise<Destination | null> {
        return await getDestination({
            destinationName: cfDestinationName
        });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public static async executeHttpRequest(cfDestinationName: string, requestObject: any) {
        if (!cfDestinationName) {
            throw new Error("No Destination name eprovided. Please provide a valid destination to execute the request");
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const destination = (await this.getCFDestination(cfDestinationName)) as any;
        if (!destination) {
            throw new Error(`Error. Could not find destination ${cfDestinationName}`);
        }

        //encode All parameters
        if (requestObject?.params) {
            requestObject.params = encodeAllParameters(requestObject?.params);
        }
        return await executeHttpRequest(destination, requestObject, {
            fetchCsrfToken: false
        });
    }

    public static async getClientCredentialsToken(tokenUrl: string, clientId: string, clientSecret: string) {
        const tokenResponse = await axios.post(
            tokenUrl,
            new URLSearchParams({
                grant_type: "client_credentials",
                client_id: clientId,
                client_secret: clientSecret
            }),
            {
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                }
            }
        );
        return tokenResponse.data.access_token;
    }
}
