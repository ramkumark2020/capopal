import { BTPIASUser, Contract, ContractStakeholder, SourcingManagersVH } from "#cds-models/opal/esourcing";
import { UsersList } from "#cds-models/VendorManagementService";
import cds from "@sap/cds";
import { Recipient } from "@microsoft/microsoft-graph-types";
import logger from "cf-nodejs-logging-support";
import { autoInjectable, container } from "tsyringe";
import { GraphService } from "../integrations/graph-service";
import { EmailBuilder } from "../utils/email-builder";
import SystemService from "./system-service";
import { QuestionnaireDepartments } from "../literals/enums";
import fs from "fs";
import { MasterData } from "#cds-models/ManageMasterDataService";
import { UserHelperService } from "./user-helper-service";
@autoInjectable()
export class EmailService {
    graphService: GraphService = container.resolve(GraphService);
    userHelperService: UserHelperService = container.resolve(UserHelperService);
    systemService: SystemService = container.resolve(SystemService);

    /** Sends an email to sourcing managers notifying of contract submission
     * @param contract - The contract object with required expands e.g. vendor
     */
    public async sendContractSubmitEmail(contract: Contract) {
        try {
            const recipients: Recipient[] = await this.getPorfolioManagers(contract);
            const subject: string = "Contract for {{business.name}} has been Submitted for Review";
            const content = `
            <p>Hi,</p>
            <p>A contract for {{business.name}} has been submitted for review.</p>
            <p>You can log into the Opal <a href="{{portal.contract}}" target="_blank">eSOURCE Contract Management</a> App via Okta to review the details and Approve.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            const portalUrl = (await this.systemService.getFrontEndPortalURL("contract-mgt")) + `&/ContractDetails/${contract?.ID}`;
            email.replaceTag("business.name", contract?.vendor?.name ?? "");
            email.replaceTag("portal.contract", portalUrl);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send contract submit email for contract - ${contract?.ID}`, error);
        }
    }
    /** Sends an email to GM Sourcing review notifying of contract L2 approval
     * @param contract - The contract object with required expands e.g. vendor
     */
    public async sendContractGMSourcingReviewEmail(contract: Contract) {
        try {
            const recipients: Recipient[] = [];
            //send to all lawyers if contract lawyer is not found
            const gmSourcing = await this.userHelperService.getGMSourcing();
            gmSourcing.forEach((lawyer: SourcingManagersVH) =>
                recipients.push({ emailAddress: { address: lawyer.email, name: `${lawyer.firstName} ${lawyer.lastName}` } })
            );
            const subject: string = "Contract for {{business.name}} requires GM Sourcing Review";
            const content = `
            <p>Hi,</p>
            <p>A contract for {{business.name}} has been submitted for GM Sourcing review.</p>
            <p>You can log into the Opal <a href="{{portal.contract}}" target="_blank">eSOURCE Contract Management</a> App via Okta to review the details and Approve.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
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
            const subject: string = "Contract for {{business.name}} has been Approved";
            const content = `
            <p>Hi,</p>
            <p>A contract for {{business.name}} has been approved.</p>
            <p>If your contract is a material contract, you will need to gain approval via the Document Execution Forms before signing.</p>
            <p>You can log into the Opal <a href="{{portal.contract}}" target="_blank">eSOURCE Contract Management</a> App via Okta to review the details. Once signed and executed, please upload the final copy.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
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
            const subject: string = "Contract for {{business.name}} has been Rejected";
            const content = `
            <p>Hi,</p>
            <p>A contract for {{business.name}} has been rejected.</p>
            <p>You can log into the Opal <a href="{{portal.contract}}" target="_blank">eSOURCE Contract Management</a> App via Okta to review the details, amend and resubmit.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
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
            const subject: string = "Contract for {{business.name}} is Expiring in 90 Days";
            const content = `
            <p>Hi,</p>
            <p>A contract for {{business.name}} is expiring in 90 days.</p>
            <p>You can log into the Opal <a href="{{portal.contract}}" target="_blank">eSOURCE Contract Management</a> App via Okta to review the detail.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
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
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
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
                      <p>Hi {{user.firstName}},</p>
                      <p>Please use the below link to access the Opal eSOURCE Vendor Portal:</p>
                      <p><a href="{{portal.vendorPortal}}" target="_blank">Questionnaire</a></p>
                      <p>{{assitanceMessage}}</p>
                      <p>Note: This questionnaire will expire after 14 days if not accessed and your account will be deactivated.</p>
                      <p>{{addComments}}</p>
                      <p>Thanks,</p>
                      <p>The Opal Sourcing Team</p>
                       <img src="cid:companyLogo" alt="Company Logo">`;
                const recipients = [{ emailAddress: { address: user.email, name: user.displayName } }];
                const email = new EmailBuilder()
                    .setSubject(subject)
                    .setContent(content.replaceAll("\n", ""))
                    .addRecipients(recipients)
                    .addAttachments(await this.getOpalLogo());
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
    /**
     * Sends an email to sourcing managers and approvers notifying of questionnaire submission
     * @param vendorId - The vendor id
     * @param vendorName - The vendor name
     * @param resultsId - The questionnaire results id
     * @param departmentId - The department id
     */
    public async sendQuestionnaireSubmissionEmail(vendorId: string, vendorName: string | undefined | null, resultsId: string, departmentId: string) {
        try {
            const smRecepients: Recipient[] = [];

            const sourcingManagers = await this.userHelperService.getSourcingManagersByVendor(vendorId);
            sourcingManagers.forEach((manager: UsersList) =>
                smRecepients.push({ emailAddress: { address: manager.email, name: `${manager.firstName} ${manager.lastName}` } })
            );
            const subject: string = "{{business.name}} Has Submitted a Questionnaire for Review";
            const content = `
            <p>Hi,</p>
            <p>{{business.name}} has submitted a questionnaire for review.</p>
            <p>You can log into the Opal <a href="{{portal.vendorMgmt}}" target="_blank">eSOURCE Vendor Management</a> App via Okta to review.</p>
            <p>{{assitanceMessage}}</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;

            let assitanceMessage = "";
            if (sourcingManagers.length > 0) {
                assitanceMessage = `If you need any assistance, please reach out to ${sourcingManagers[0].firstName} ${sourcingManagers[0].lastName} at ${sourcingManagers[0].email}`;
            }

            const portalUrl = (await this.systemService.getFrontEndPortalURL("vendor-mgt")) + `&/Questionnaire/${resultsId}`;

            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(smRecepients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            email.replaceTag("business.name", vendorName ?? "");
            email.replaceTag("assitanceMessage", "");
            email.replaceTag("portal.vendorMgmt", portalUrl);
            await this.graphService.sendEmail(email.build());

            //send email to approvers - Appovers are based on department, if department is all, send to all approvers
            const recipients: Recipient[] = [];
            const approvers = await this.getApproversByDepartment(departmentId);
            approvers.forEach((approver: UsersList) =>
                recipients.push({ emailAddress: { address: approver.email, name: `${approver.firstName} ${approver.lastName}` } })
            );
            const emailApprovers = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            emailApprovers.replaceTag("business.name", vendorName ?? "");
            emailApprovers.replaceTag("portal.vendorMgmt", portalUrl);
            emailApprovers.replaceTag("assitanceMessage", assitanceMessage);
            await this.graphService.sendEmail(emailApprovers.build());
        } catch (error) {
            this.handleEmailError(`Failed to send questionnaire submission email`, error);
        }
    }
    /**
     * Sends an email to sourcing managers and vednor users notifying of questionnaire approval
     * @param vendorId - The vendor id
     * @param vendorName - The vendor name
     */
    public async sendQuestionnaireApprovalEmail(vendorId: string, vendorName: string | undefined | null) {
        try {
            const sourcingManagers = await this.userHelperService.getSourcingManagersByVendor(vendorId);
            const smRecepients: Recipient[] = [];
            sourcingManagers.forEach((manager: UsersList) =>
                smRecepients.push({ emailAddress: { address: manager.email, name: `${manager.firstName} ${manager.lastName}` } })
            );
            let assitanceMessage = "";
            if (sourcingManagers.length > 0) {
                assitanceMessage = `If you need any assistance, please reach out to ${sourcingManagers[0].firstName} ${sourcingManagers[0].lastName} at ${sourcingManagers[0].email}`;
            }
            const subject: string = "{{business.name}}'s Questionnaire Has Been Approved!";
            const content = `
            <p>Hi,</p>
            <p>{{business.name}}'s questionnaire has been fully approved.</p>          
            <p>{{assitanceMessage}}</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;

            const emailSMs = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(smRecepients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            emailSMs.replaceTag("business.name", vendorName ?? "");
            emailSMs.replaceTag("assitanceMessage", assitanceMessage);
            await this.graphService.sendEmail(emailSMs.build());

            const recipients: Recipient[] = [];
            const vendorUsers = await this.userHelperService.getVendorUsers(vendorId);
            vendorUsers.forEach((user: UsersList) =>
                recipients.push({ emailAddress: { address: user.email, name: `${user.firstName} ${user.lastName}` } })
            );
            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            email.replaceTag("business.name", vendorName ?? "");
            email.replaceTag("assitanceMessage", assitanceMessage);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send questionnaire approval email`, error);
        }
    }
    /**
     *  Sends an email to sourcing managers and vendor users notifying of questionnaire rejection
     * @param vendorId
     * @param vendorName
     * @param resultsId
     */
    public async sendQuestionnaireRejectionEmail(vendorId: string, vendorName: string | undefined | null, resultsId: string) {
        try {
            const sourcingManagers = await this.userHelperService.getSourcingManagersByVendor(vendorId);
            const smRecepients: Recipient[] = [];
            sourcingManagers.forEach((manager: UsersList) =>
                smRecepients.push({ emailAddress: { address: manager.email, name: `${manager.firstName} ${manager.lastName}` } })
            );
            let assitanceMessage = "";
            if (sourcingManagers.length > 0) {
                assitanceMessage = `If you need any assistance, please reach out to ${sourcingManagers[0].firstName} ${sourcingManagers[0].lastName} at ${sourcingManagers[0].email}`;
            }
            const subject: string = "{{business.name}}'s Questionnaire Has Been Rejected!";
            const smContent = `
            <p>Hi,</p>
            <p>{{business.name}}'s questionnaire has been rejected.</p>          
            <p>You can log into the Opal eSOURCE Vendor Management App via Okta and review the details.</p>
             <p><a href="{{portal.vendorMgmt}}" target="_blank">eSOURCE Vendor Management</a></p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const mgmtUrl = (await this.systemService.getFrontEndPortalURL("vendor-mgt")) + "";
            const emailSMs = new EmailBuilder()
                .setSubject(subject)
                .setContent(smContent.replaceAll("\n", ""))
                .addRecipients(smRecepients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            emailSMs.replaceTag("business.name", vendorName ?? "");
            emailSMs.replaceTag("portal.vendorMgmt", mgmtUrl);
            await this.graphService.sendEmail(emailSMs.build());

            const content = `
            <p>Hi,</p>
            <p>{{business.name}}'s questionnaire has been rejected.</p>          
            <p>Please use the below link to access the Opal eSOURCE Vendor Portal and and review the details.</p>
            <p><a href="{{portal.vendorPortal}}" target="_blank">Vendor Portal</a></p>
            <p>{{assitanceMessage}}</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const recipients: Recipient[] = [];
            const vendorUsers = await this.userHelperService.getVendorUsers(vendorId);
            vendorUsers.forEach((user: UsersList) =>
                recipients.push({ emailAddress: { address: user.email, name: `${user.firstName} ${user.lastName}` } })
            );
            const portalUrl = (await this.systemService.getFrontEndPortalURL("vendor-portal")) + `#/Questionnaire/${resultsId}`;
            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            email.replaceTag("business.name", vendorName ?? "");
            email.replaceTag("assitanceMessage", assitanceMessage);
            email.replaceTag("portal.vendorPortal", portalUrl);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send questionnaire rejection email`, error);
        }
    }
    /**
     * Sends an email to vendor users notifying of RFI
     * @param rfiComments - The RFI comments
     * @param vendorId - The vendor id
     * @param resultsId - The questionnaire results id
     */
    public async sendRFIEmailToVendorUsers(rfiComments: string, vendorId: string, resultsId: string) {
        try {
            const subject: string = "Opal is Requesting More Information on your Questionnaire";
            const content = `
            <p>Hi,</p>
            <p>Opal has requested more information on your questionnaire answers.</p>
            <p>{{rfiComments}}</p>
            <p>Please use the below link to access the Opal eSOURCE Vendor Portal and resubmit the questionnaire.</p>
            <p><a href="{{portal.vendorPortal}}" target="_blank">Vendor Portal</a></p>
            <p>{{assitanceMessage}}</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            let sourcingManagers: UsersList[] = [];
            let assitanceMessage = "";
            if (vendorId) {
                sourcingManagers = await this.userHelperService.getSourcingManagersByVendor(vendorId);
                if (sourcingManagers.length > 0) {
                    assitanceMessage = `If you need any assistance, please reach out to ${sourcingManagers[0].firstName} ${sourcingManagers[0].lastName} at ${sourcingManagers[0].email}`;
                }
            }
            const recipients: Recipient[] = [];
            const vendorUsers = await this.userHelperService.getVendorUsers(vendorId);
            vendorUsers.forEach((user: UsersList) =>
                recipients.push({ emailAddress: { address: user.email, name: `${user.firstName} ${user.lastName}` } })
            );
            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            const portalUrl = (await this.systemService.getFrontEndPortalURL("vendor-portal")) + `#/Questionnaire/${resultsId}`;
            email.replaceTag("rfiComments", rfiComments);
            email.replaceTag("portal.vendorPortal", portalUrl);
            email.replaceTag("assitanceMessage", assitanceMessage);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send RFI email to vendor users`, error);
        }
    }

    /**
     * Sends an email to sourcing managers notifying of RFI
     * @param vendorId - The vendor id
     * @param vendorName - The vendor name
     * @param resultsId - The questionnaire results id
     */
    public async sendCertificateExpiredEmail(vendorId: string, vendorName: string | undefined | null) {
        try {
            const sourcingManagers = await this.userHelperService.getSourcingManagersByVendor(vendorId);
            const smRecepients: Recipient[] = [];
            sourcingManagers.forEach((manager: UsersList) =>
                smRecepients.push({ emailAddress: { address: manager.email, name: `${manager.firstName} ${manager.lastName}` } })
            );
            let assitanceMessage = "";
            if (sourcingManagers.length > 0) {
                assitanceMessage = `If you need any assistance, please reach out to ${sourcingManagers[0].firstName} ${sourcingManagers[0].lastName} at ${sourcingManagers[0].email}`;
            }
            const subject: string = "{{business.name}}'s Certificate Has Expired";
            const smContent = `
            <p>Hi,</p>
            <p>{{business.name}}'s certificate has expired.</p>          
            <p>You can log into the Opal eSOURCE Vendor Management App via Okta to review the details.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;

            const emailSMs = new EmailBuilder()
                .setSubject(subject)
                .setContent(smContent.replaceAll("\n", ""))
                .addRecipients(smRecepients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            emailSMs.replaceTag("business.name", vendorName ?? "");
            await this.graphService.sendEmail(emailSMs.build());

            const content = `
            <p>Hi,</p>
            <p>{{business.name}}'s certificate has expired.</p>          
            <p>You can use the below link to access the Opal eSOURCE Vendor Portal and upload a new copy of your certificate.</p>
            <p><a href="{{portal.vendorPortal}}" target="_blank">Vendor Portal</a></p>
            <p>{{assitanceMessage}}</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const recipients: Recipient[] = [];
            const vendorUsers = await this.userHelperService.getVendorUsers(vendorId);
            vendorUsers.forEach((user: UsersList) =>
                recipients.push({ emailAddress: { address: user.email, name: `${user.firstName} ${user.lastName}` } })
            );
            const portalUrl = (await this.systemService.getFrontEndPortalURL("vendor-portal")) + "";
            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            email.replaceTag("business.name", vendorName ?? "");
            email.replaceTag("assitanceMessage", assitanceMessage);
            email.replaceTag("portal.vendorPortal", portalUrl);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send certificate expired email`, error);
        }
    }
    /**
     *  Sends an email to sourcing managers notifying of questionnaire expiration
     * @param vendorId
     * @param vendorName
     */
    public async sendVendorQuestionnaireExpiredEmail(vendorId: string, vendorName: string | undefined | null) {
        try {
            const sourcingManagers = await this.userHelperService.getSourcingManagersByVendor(vendorId);
            const smRecepients: Recipient[] = [];
            sourcingManagers.forEach((manager: UsersList) =>
                smRecepients.push({ emailAddress: { address: manager.email, name: `${manager.firstName} ${manager.lastName}` } })
            );
            const subject: string = "{{business.name}}'s Questionnaire Has Expired";
            const smContent = `
            <p>Hi,</p>
            <p>{{business.name}}'s questionnaire has expired.</p>
            <p>You can log into the Opal eSOURCE Vendor Management App via Okta to assign a new questionnaire.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const emailSMs = new EmailBuilder()
                .setSubject(subject)
                .setContent(smContent.replaceAll("\n", ""))
                .addRecipients(smRecepients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            emailSMs.replaceTag("business.name", vendorName ?? "");
            await this.graphService.sendEmail(emailSMs.build());
        } catch (error) {
            this.handleEmailError(`Failed to send vendor questionnaire expired email`, error);
        }
    }
    /**
     *  Sends an email to sourcing managers notifying of questionnaire expiring
     * @param vendorId
     * @param vendorName
     */
    public async sendVendorQuestionnaireExpiringEmail(vendorId: string, vendorName: string | undefined | null) {
        try {
            const sourcingManagers = await this.userHelperService.getSourcingManagersByVendor(vendorId);
            const smRecepients: Recipient[] = [];
            sourcingManagers.forEach((manager: UsersList) =>
                smRecepients.push({ emailAddress: { address: manager.email, name: `${manager.firstName} ${manager.lastName}` } })
            );
            const subject: string = "{{business.name}}'s Questionnaire is Expiring";
            const smContent = `
            <p>Hi,</p>
            <p>{{business.name}}'s questionnaire is expiring.</p>
            <p>You can log into the Opal eSOURCE Vendor Management App via Okta to assign a new questionnaire.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const emailSMs = new EmailBuilder()
                .setSubject(subject)
                .setContent(smContent.replaceAll("\n", ""))
                .addRecipients(smRecepients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            emailSMs.replaceTag("business.name", vendorName ?? "");
            await this.graphService.sendEmail(emailSMs.build());
        } catch (error) {
            this.handleEmailError(`Failed to send vendor questionnaire expiring email`, error);
        }
    }

    /**
     * Sends an email to sourcing managers notifying of certificate submission
     * @param vendorId
     * @param vendorName
     */
    public async sendVendorCertificateSubmittedEmail(vendorId: string, vendorName: string | undefined | null) {
        try {
            const sourcingManagers = await this.userHelperService.getSourcingManagersByVendor(vendorId);
            const smRecepients: Recipient[] = [];
            sourcingManagers.forEach((manager: UsersList) =>
                smRecepients.push({ emailAddress: { address: manager.email, name: `${manager.firstName} ${manager.lastName}` } })
            );
            const subject: string = "{{business.name}} Has Uploaded a Certificate";
            const smContent = `
            <p>Hi,</p>
            <p>{{business.name}} has uploaded a new certificate.</p>
            <p>Please log into the Opal eSOURCE Vendor Management App via Okta to review the details the certificate.</p>
             <p><a href="{{portal.vendorMgmt}}" target="_blank">eSOURCE Vendor Management</a></p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const portalUrl = (await this.systemService.getFrontEndPortalURL("vendor-mgt")) + "";
            const emailSMs = new EmailBuilder()
                .setSubject(subject)
                .setContent(smContent.replaceAll("\n", ""))
                .addRecipients(smRecepients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            emailSMs.replaceTag("business.name", vendorName ?? "");
            emailSMs.replaceTag("portal.vendorMgmt", portalUrl);
            await this.graphService.sendEmail(emailSMs.build());
        } catch (error) {
            this.handleEmailError(`Failed to send vendor certificate submitted email`, error);
        }
    }

    /**
     * Send welcom email to new vendor user
     */
    public async sendVendorUserWelcomeEmail(user: UsersList) {
        try {
            const subject: string = "Welcome to Opal!";
            const content = `
            <p>Hi {{user.firstName}},</p>
            <p>Welcome to the Opal eSOURCE Vendor Portal.</p>
            <p>Please activate your account and set your password via the email from SAP IAS, then use the below link to access the Opal eSOURCE Vendor Portal:</p>
            <p><a href="{{portal.vendorPortal}}" target="_blank">Opal eSOURCE Vendor Portal</a></p>
            <p>In the Opal eSOURCE Vendor Portal, you can complete questionnaires and upload your certificates.</p>
            <p>Thanks,</p>
            <p>The Opal Sourcing Team</p>
             <img src="cid:companyLogo" alt="Company Logo">`;
            const recipients = [{ emailAddress: { address: user.email, name: user.displayName } }];
            const email = new EmailBuilder()
                .setSubject(subject)
                .setContent(content.replaceAll("\n", ""))
                .addRecipients(recipients)
                .addAttachments(await this.getOpalLogo());
            //set replacement tags
            const portalUrl = (await this.systemService.getFrontEndPortalURL("vendor-portal")) + "";
            email.replaceTag("user.firstName", user?.firstName ?? "");
            email.replaceTag("portal.vendorPortal", portalUrl);
            await this.graphService.sendEmail(email.build());
        } catch (error) {
            this.handleEmailError(`Failed to send vendor user welcome email`, error);
        }
    }
    /** PRIVATE METHODS */

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private handleEmailError(message: string, error: any) {
        logger.error(message, error);
    }

    /**
     * Prepares recipient list for contract submit for L1 approvers
     * @param contract - Contract object
     * @returns List of recipients
     */
    private async getPorfolioManagers(contract: Contract) {
        const { MasterData } = cds.entities("opal.esourcing");
        const portfolioManagers: string[] = [];
        if (contract.portfolioCategories) {
            for (const portfolioCategory of contract.portfolioCategories) {
                const results = await SELECT.from(MasterData)
                    .where({ category: "PORTFOLIOMGR", parent_code: portfolioCategory.code })
                    .columns("description");
                results.forEach((result: MasterData) => {
                    if (result.description) {
                        portfolioManagers.push(result.description);
                    }
                });
            }
        }
        const recipients: Recipient[] = [];
        for (const managerEmail of portfolioManagers) {
            const hanaUser = await this.userHelperService.getHanaUserByEmail(managerEmail);
            if (hanaUser) {
                recipients.push({ emailAddress: { address: hanaUser.email, name: `${hanaUser.firstName} ${hanaUser.lastName}` } });
            } else {
                recipients.push({ emailAddress: { address: managerEmail, name: managerEmail } });
            }
        }
        return recipients;
    }

    /**
     * Prepares recipient list for contract approval/rejection
     * @param contract - Contract object
     * @returns List of recipients
     */
    private async getContractApprovalRecipients(contract: Contract) {
        const recipients: Recipient[] = [];
        const createByUser = await this.userHelperService.getHanaUserByEmail(contract.createdBy as string);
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

    private async getApproversByDepartment(departmentId: string) {
        const usersList: UsersList[] = [];
        switch (departmentId) {
            case QuestionnaireDepartments.ENVIRONMENT:
                usersList.push(...(await this.userHelperService.getEnvironmentalApprovers()));
                break;
            case QuestionnaireDepartments.HEALTH_SAFETY:
                usersList.push(...(await this.userHelperService.getHealthAndSafetyApprovers()));
                break;
            case QuestionnaireDepartments.PROCUREMENT:
                // No approvers will be added for the procurement department as per the new requirement.
                break;
            default:
                usersList.push(...(await this.userHelperService.getEnvironmentalApprovers()));
                usersList.push(...(await this.userHelperService.getHealthAndSafetyApprovers()));
                break;
        }
        return usersList;
    }
    /** Returns the base64 encoded image of the Opal logo */
    private async getOpalLogo() {
        const filePath = "srv/resources/opal_logo.png";
        const base64Encoded = fs.readFileSync(filePath).toString("base64");

        return [
            {
                "@odata.type": "#microsoft.graph.fileAttachment",
                name: "companyLogo.png",
                contentId: "companyLogo",
                contentType: "image/png",
                contentBytes: base64Encoded
            }
        ];
    }
}
