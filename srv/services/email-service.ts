import { ContractsOverview } from "#cds-models/ContractManagementService";
import { BTPIASUser, SourcingManagersVH } from "#cds-models/opal/esourcing";
import { Recipient } from "@microsoft/microsoft-graph-types";
import cds from "@sap/cds";
import logger from "cf-nodejs-logging-support";
import { autoInjectable, container } from "tsyringe";
import { GraphService } from "../integrations/graph-service";
import { EmailBuilder } from "../utils/email-builder";
import SystemService from "./system-service";
import { UserManagementHelperService } from "./user-management-service";
import { UsersList } from "#cds-models/VendorManagementService";
@autoInjectable()
export class EmailService {
    graphService: GraphService = container.resolve(GraphService);
    userService: UserManagementHelperService = container.resolve(UserManagementHelperService);
    systemService: SystemService = container.resolve(SystemService);

    /** Sends an email to the user with the questionnaire link
     * @param contractId - The id of the contract
     *
     *  */

    public async sendContractSubmitEmail(contractId: string) {
        try {
            const { ContractsOverview } = cds.entities("opal.esourcing");
            const contract = (await cds.run(SELECT.one.from(ContractsOverview).where({ ID: contractId }))) as ContractsOverview;
            const recipients: Recipient[] = [];
            const sourcingManagers = await this.userService.getSourcingManagers();
            sourcingManagers.forEach((manager: SourcingManagersVH) =>
                recipients.push({ emailAddress: { address: manager.email, name: manager.name } })
            );
            const subject: string = "Contract for {{business.name}} has been Submitted for Review";
            const content = `
            <p>Hi,</p>
            <p>A contract for {{business.name}} has been submitted for review.</p>
            <p>You can log into the Opal <a href="{{portal.contract}}" target="_blank">eSOURCE Contract Management</a> App via Okta to review the details and Approve.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>`;
            const email = new EmailBuilder().setSubject(subject).setContent(content.replaceAll("\n", "")).addRecipients(recipients);
            //set replacement tags
            const portalUrl = (await this.systemService.getFrontEndPortalURL("contract-mgt")) + `&/ContractDetails/${contractId}`;
            email.replaceTag("business.name", contract?.vendorName ?? "");
            email.replaceTag("portal.contract", portalUrl);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send contract submit email for contract - ${contractId}`, error);
        }
    }

    /**
     * Sends an email to the user with the questionnaire link
     *  @param sourcingManagers - The sourcing managers to send the email to
     * @param users - The users to send the email to
     * @param comments - The comments to include in the email
     * @param resultsId - The id of the questionnaire results
     * @returns void
     * @throws Error
     *
     *  */
    public async sendInviteToQuestionnaireEmail(sourcingManagers: BTPIASUser[], users: UsersList[], comments: string, resultsId: string) {
        try {
            let assitanceMessage = "";
            if (sourcingManagers.length > 0) {
                assitanceMessage = `If you need any assistance, please reach out to ${sourcingManagers[0].firstName} ${sourcingManagers[0].lastName} at ${sourcingManagers[0].email}`;
            }
            const addComments = comments ? `Additional Comments: ${comments}` : "";
            const subject: string = "You’ve Been Assigned a Questionnaire!";
            users.forEach(async (user) => {
                const content = `
                      <h1>Hi {{user.firstName}},</h1>
                      <p>Please use the below link to access the Opal eSOURCE Vendor Portal:</p>
                      <p><a href="{{portal.vendorPortal}}" target="_blank">Questionnaire</a></p>
                      <p>{{assitanceMessage}}</p>
                      <p>Note: This questionnaire will expire after 14 days if not accessed and your account will be deactivated.</p>
                      <p>{{addComments}}</p>
                      <p>Thanks,</p>
                      <p>The Opal Sourcing Team</p>`;
                const recipients = [{ emailAddress: { address: user.email, name: user.displayName } }];

                const email = new EmailBuilder().setSubject(subject).setContent(content.replaceAll("\n", "")).addRecipients(recipients);
                //set replacement tags
                const portalUrl = (await this.systemService.getFrontEndPortalURL("vendor-portal")) + `#/Questionnaire/${resultsId}`;
                email.replaceTag("user.firstName", user?.firstName ?? "");
                email.replaceTag("assitanceMessage", assitanceMessage);
                email.replaceTag("addComments", addComments);
                email.replaceTag("portal.vendorPortal", portalUrl);
                await this.graphService.sendEmail(email.build());
            });
        } catch (error) {
            this.handleEmailError(`Failed to send invite to questionnaire for Questionnaire Results id ${resultsId}`, error);
        }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private handleEmailError(message: string, error: any) {
        logger.error(message, error);
    }
}
