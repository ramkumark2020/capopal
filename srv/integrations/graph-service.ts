import { autoInjectable, container } from "tsyringe";
import "isomorphic-fetch";
import { DestinationService } from "./destination-service";
import { getDestination } from "@sap-cloud-sdk/connectivity";
import { DESTINATIONS } from "../literals/constants";
import { Client } from "@microsoft/microsoft-graph-client";
import { GeneralHTTPException } from "../exceptions/custom-exceptions";
import { MyError } from "../types/common-types";
import { makeClient } from "./graph-client";

@autoInjectable()
export class GraphService {
    graphClient: Client;
    destService: DestinationService = container.resolve(DestinationService);
    public async sendEmail() {
        const mail = {
            subject: "Microsoft Graph JavaScript Sample",
            toRecipients: [
                {
                    emailAddress: {
                        address: "ramkumark2020@gmail.com"
                    }
                }
            ],
            body: {
                content: "<h1>MicrosoftGraph JavaScript Sample</h1>Check out https://github.com/microsoftgraph/msgraph-sdk-javascript",
                contentType: "html"
            }
        };

        try {
            // When using application permissions, you may need to use a specific user ID,
            // e.g., `/users/{userId}/sendMail`
            // let res1 = await this.graphClient.api("/me").query({ $select: "displayName" }).get();
            // let res2 = await this.graphClient.api("/me").query("$select=displayName").get();
            // let res3 = await this.graphClient.api("/me").select("displayName").get();
            // let userDetails = await this.graphClient.api("/me").get();
            const destination = await getDestination({
                destinationName: DESTINATIONS.MSGRAPH
            });
            if (destination) {
                this.graphClient = makeClient({
                    tenantId: "a1f075fd-4fd4-4909-b9ae-e208ca2599e0",
                    clientId: destination?.clientId ? destination?.clientId : "",
                    clientSecret: destination.clientSecret ? destination.clientSecret : "",
                    debugLogging: true
                });
                //   let userDetails = await this.graphClient.api("/me").get();
                await this.graphClient.api("/me/sendMail").post({ message: mail });
            }
        } catch (error) {
            const err = error as MyError;
            if (err.message) throw new GeneralHTTPException(err.message, 400);
        }
    }
    public async getAccessTokenFromDestination(): Promise<string> {
        // Retrieve destination configuration from SAP BTP destination service.
        const destination = await getDestination({
            destinationName: DESTINATIONS.MSGRAPH
        });

        // Ensure that the destination contains an auth token
        if (!destination?.authTokens || destination.authTokens.length === 0) {
            throw new Error(`No auth tokens available for destination`);
        }

        // Return the first token’s value (the SDK handles token caching and refreshing)
        return destination.authTokens[0].value;
    }
}
