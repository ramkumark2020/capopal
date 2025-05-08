import { Client } from "@microsoft/microsoft-graph-client";
import { Message, Recipient } from "@microsoft/microsoft-graph-types";
import { getDestination } from "@sap-cloud-sdk/connectivity";
import logger from "cf-nodejs-logging-support";
import "isomorphic-fetch";
import { autoInjectable, container } from "tsyringe";
import { GeneralHTTPException } from "../exceptions/custom-exceptions";
import { I18n } from "../i18n/i18n";
import { DESTINATIONS, MSGRAPH } from "../literals/constants";
import { MyError } from "../types/common-types";
import { DestinationService } from "./destination-service";
import { ApprovedEmailUser } from "#cds-models/opal/esourcing";
import cds from "@sap/cds";

@autoInjectable()
export class GraphService {
    /**
     * Initializes a Microsoft Graph client with an authentication provider.
     * The authentication provider retrieves an access token from a destination.
     *
     * @property {Client} graphClient - The Microsoft Graph client instance.
     *
     */
    graphClient: Client = Client.init({
        authProvider: (done) => {
            (async () => {
                try {
                    const token = await this.getAccessTokenFromDestination();
                    done(null, token);
                } catch (error) {
                    done(error, null);
                }
            })();
        }
    });
    /**
     * Initializes a DestinationService instance.
     *
     * @property {DestinationService} destService - The DestinationService instance.
     */
    destService: DestinationService = container.resolve(DestinationService);
    /**
     * Sends an email using the Microsoft Graph API.
     *
     * @param {Message} mailContent - The content of the email to be sent.
     * @returns {Promise<void>} A promise that resolves when the email is sent.
     * @throws {GeneralHTTPException} Throws an exception if there is an error sending the email.
     */
    public async sendEmail(mailContent: Message): Promise<void> {
        try {
            if (!mailContent.toRecipients?.length) {
                logger.warn(`No recipient provided for email. Email will be discarded`, mailContent);
                return;
            }
            const { ApprovedEmailUsers } = cds.entities("opal.esourcing");
            const users: ApprovedEmailUser[] = await SELECT.from(ApprovedEmailUsers);
            if (users.length > 0) {
                const recipients = mailContent.toRecipients;
                const approvedReceipients: Recipient[] = [];
                for (const recipient of recipients) {
                    const recipientEmail = recipient.emailAddress;
                    const isApproved =
                        recipientEmail &&
                        recipientEmail.address &&
                        users.some((user) => user.email?.toLowerCase() === recipientEmail?.address?.toLowerCase());
                    if (isApproved) {
                        approvedReceipients.push(recipient);
                    }
                }
                mailContent.toRecipients = approvedReceipients;
            }
            if (!mailContent.toRecipients?.length) {
                logger.warn(`No approved recipient provided for email. Email will be discarded`, mailContent);
                return;
            }
            const destination = await getDestination({
                destinationName: DESTINATIONS.MSGRAPH
            });
            if (destination) {
                this.graphClient
                    .api(`/users/${destination.originalProperties?.destinationConfiguration[MSGRAPH.MAILBOX]}/sendMail`) // Shared mailbox e-mail address
                    .header("Content-type", "application/json")
                    .post({ message: mailContent });
            }
        } catch (error) {
            const err = error as MyError;
            if (err.message) {
                throw new GeneralHTTPException(err.message, 400);
            } else {
                throw new GeneralHTTPException(await I18n.getTextfromi18n("UNEXPECTED_ERROR"), 400);
            }
        }
    }
    /**
     * Retrieves an access token from the SAP BTP destination service.
     *
     * @returns {Promise<string>} A promise that resolves to the access token string.
     * @throws {Error} If no auth tokens are available for the specified destination.
     *
     * This method fetches the destination configuration using the destination name
     * specified in the `DESTINATIONS.MSGRAPH` constant. It ensures that the destination
     * contains at least one authentication token and returns the value of the first token.
     * The SDK handles token caching and refreshing.
     */
    private async getAccessTokenFromDestination(): Promise<string> {
        // Retrieve destination configuration from SAP BTP destination service.
        const destination = await getDestination({
            destinationName: DESTINATIONS.MSGRAPH
        });

        // Ensure that the destination contains an auth token
        if (!destination?.authTokens || destination.authTokens.length === 0) {
            throw new GeneralHTTPException(await I18n.getTextfromi18n("ERR_NO_AUTH_TOKEN"), 400);
        }

        // Return the first token’s value (the SDK handles token caching and refreshing)
        return destination.authTokens ? destination.authTokens[0].value : "";
    }
}
