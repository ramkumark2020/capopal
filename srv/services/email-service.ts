import { ContractsOverview } from "#cds-models/ContractManagementService";
import { SourcingManagersVH } from "#cds-models/opal/esourcing";
import { Recipient } from "@microsoft/microsoft-graph-types";
import cds from "@sap/cds";
import logger from "cf-nodejs-logging-support";
import { autoInjectable, container } from "tsyringe";
import { GraphService } from "../integrations/graph-service";
import { EmailBuilder } from "../utils/email-builder";
import SystemService from "./system-service";
import { UserManagementHelperService } from "./user-management-service";
@autoInjectable()
export class EmailService {
    graphService: GraphService = container.resolve(GraphService);
    userService: UserManagementHelperService = container.resolve(UserManagementHelperService);
    systemService: SystemService = container.resolve(SystemService);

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

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private handleEmailError(message: string, error: any) {
        logger.error(message, error);
    }
}
