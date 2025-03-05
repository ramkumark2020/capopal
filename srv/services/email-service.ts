import { BTPIASUser, Contract, ContractStakeholder, SourcingManagersVH } from "#cds-models/opal/esourcing";
import { UsersList } from "#cds-models/VendorManagementService";
import { Recipient } from "@microsoft/microsoft-graph-types";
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

    /** Sends an email to sourcing managers notifying of contract submission
     * @param contract - The contract object with required expands e.g. vendor
     */
    public async sendContractSubmitEmail(contract: Contract) {
        try {
            const recipients: Recipient[] = [];
            const sourcingManagers = await this.userService.getSourcingManagers();
            sourcingManagers.forEach((manager: SourcingManagersVH) =>
                recipients.push({ emailAddress: { address: manager.email, name: `${manager.firstName} ${manager.lastName}` } })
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
            const portalUrl = (await this.systemService.getFrontEndPortalURL("contract-mgt")) + `&/ContractDetails/${contract?.ID}`;
            email.replaceTag("business.name", contract?.vendor?.name ?? "");
            email.replaceTag("portal.contract", portalUrl);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send contract submit email for contract - ${contract?.ID}`, error);
        }
    }
    /** Sends an email to legal team review notifying of contract L2 approval
     * @param contract - The contract object with required expands e.g. vendor, lawyerReview
     */
    public async sendContractEmailForLegalApproval(contract: Contract) {
        try {
            const recipients: Recipient[] = [];
            if (contract.lawyerReview?.email) {
                recipients.push({
                    emailAddress: {
                        address: contract.lawyerReview?.email,
                        name: `${contract.lawyerReview?.firstName} ${contract.lawyerReview?.lastName}`
                    }
                });
            } else {
                //send to all lawyers if contract lawyer is not found
                const legalTeam = await this.userService.getLegalReviewers();
                legalTeam.forEach((lawyer: SourcingManagersVH) =>
                    recipients.push({ emailAddress: { address: lawyer.email, name: `${lawyer.firstName} ${lawyer.lastName}` } })
                );
            }
            const subject: string = "Contract for {{business.name}} requires Legal Review";
            const content = `
            <p>Hi,</p>
            <p>A contract for {{business.name}} has been submitted for legal review.</p>
            <p>You can log into the Opal <a href="{{portal.contract}}" target="_blank">eSOURCE Contract Management</a> App via Okta to review the details and Approve.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>`;
            const email = new EmailBuilder().setSubject(subject).setContent(content.replaceAll("\n", "")).addRecipients(recipients);
            //set replacement tags
            const portalUrl = (await this.systemService.getFrontEndPortalURL("contract-mgt")) + `&/ContractDetails/${contract.ID}`;
            email.replaceTag("business.name", contract?.vendor?.name ?? "");
            email.replaceTag("portal.contract", portalUrl);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send contract submit for legal review email for contract - ${contract?.ID}`, error);
        }
    }
    /** Sends an email on contract approval to notify all relevant parties
     * @param contract - The contract object with required expands e.g. vendor
     */
    public async sendContractApprovedEmail(contract: Contract) {
        try {
            const recipients: Recipient[] = await this.getContractApprovalRecipients(contract);
            const subject: string = "Contract for {business.name} has been Approved";
            const content = `
            <p>Hi,</p>
            <p>A contract for {business.name} has been approved.</p>
            <p>If your contract is a material contract, you will need to gain approval via the Document Execution Forms before signing.</p>
            <p>You can log into the Opal <a href="{{portal.contract}}" target="_blank">eSOURCE Contract Management</a> App via Okta to review the details. Once signed and executed, please upload the final copy.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>`;
            const email = new EmailBuilder().setSubject(subject).setContent(content.replaceAll("\n", "")).addRecipients(recipients);
            //set replacement tags
            const portalUrl = (await this.systemService.getFrontEndPortalURL("contract-mgt")) + `&/ContractDetails/${contract.ID}`;
            email.replaceTag("business.name", contract.vendor?.name ?? "");
            email.replaceTag("portal.contract", portalUrl);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send contract approval email for contract - ${contract.ID}`, error);
        }
    }
    /** Sends an email on contract rejection to notify all relevant parties
     * @param contract - The contract object with required expands e.g. vendor
     */
    public async sendContractRejectedEmail(contract: Contract) {
        try {
            const recipients: Recipient[] = await this.getContractApprovalRecipients(contract);
            const subject: string = "Contract for {business.name} has been Rejected";
            const content = `
            <p>Hi,</p>
            <p>A contract for {business.name} has been rejected.</p>
            <p>You can log into the Opal <a href="{{portal.contract}}" target="_blank">eSOURCE Contract Management</a> App via Okta to review the details, amend and resubmit.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>`;
            const email = new EmailBuilder().setSubject(subject).setContent(content.replaceAll("\n", "")).addRecipients(recipients);
            //set replacement tags
            const portalUrl = (await this.systemService.getFrontEndPortalURL("contract-mgt")) + `&/ContractDetails/${contract.ID}`;
            email.replaceTag("business.name", contract.vendor?.name ?? "");
            email.replaceTag("portal.contract", portalUrl);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send contract rejection email for contract - ${contract.ID}`, error);
        }
    }
    /** Sends an email on contract rejection to notify all relevant parties
     * @param contract - The contract object with required expands e.g. vendor
     */
    public async sendContractExpiringEmail(contract: Contract) {
        try {
            const recipients: Recipient[] = await this.getContractApprovalRecipients(contract);
            const subject: string = "Contract for {business.name} is Expiring in 90 Days";
            const content = `
            <p>Hi,</p>
            <p>A contract for {business.name} is expiring in 90 days.</p>
            <p>You can log into the Opal <a href="{{portal.contract}}" target="_blank">eSOURCE Contract Management</a> App via Okta to review the detail.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>`;
            const email = new EmailBuilder().setSubject(subject).setContent(content.replaceAll("\n", "")).addRecipients(recipients);
            //set replacement tags
            const portalUrl = (await this.systemService.getFrontEndPortalURL("contract-mgt")) + `&/ContractDetails/${contract.ID}`;
            email.replaceTag("business.name", contract.vendor?.name ?? "");
            email.replaceTag("portal.contract", portalUrl);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send contract expiring email for contract - ${contract.ID}`, error);
        }
    }

    /** Sends an email when contract is expired
     * @param contract - The contract object with required expands e.g. vendor
     */
    public async sendContractExpiredEmail(contract: Contract) {
        try {
            const recipients: Recipient[] = await this.getContractApprovalRecipients(contract);
            const subject: string = "Contract for {{business.name}} has Expired";
            const content = `
            <p>Hi,</p>
            <p>A contract for {{business.name}} has expired.</p>
            <p>You can log into the Opal <a href="{{portal.contract}}" target="_blank">eSOURCE Contract Management</a> App via Okta to review the details, extend/renew or close the contract.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>`;
            const email = new EmailBuilder().setSubject(subject).setContent(content.replaceAll("\n", "")).addRecipients(recipients);
            //set replacement tags
            const portalUrl = (await this.systemService.getFrontEndPortalURL("contract-mgt")) + `&/ContractDetails/${contract.ID}`;
            email.replaceTag("business.name", contract.vendor?.name ?? "");
            email.replaceTag("portal.contract", portalUrl);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send contract expired email for contract - ${contract.ID}`, error);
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
    /**
     * Prepares recipient list for contract approval/rejection
     * @param contract - Contract object
     * @returns List of recipients
     */
    private async getContractApprovalRecipients(contract: Contract) {
        const recipients: Recipient[] = [];
        const createByUser = await this.userService.getHanaUserByEmail(contract.createdBy as string);
        if (createByUser)
            recipients.push({ emailAddress: { address: createByUser.email, name: `${createByUser.firstName} ${createByUser.lastName}` } });
        contract.stakeholders?.forEach((stakeholder: ContractStakeholder) => {
            if (stakeholder.user)
                recipients.push({
                    emailAddress: { address: stakeholder.user.email, name: `${stakeholder.user.firstName} ${stakeholder.user.lastName}` }
                });
        });
        return recipients;
    }
}
