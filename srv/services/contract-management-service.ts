/* eslint-disable @typescript-eslint/no-explicit-any */
import { Contract, ContractChangeLog, ContractPermissions, ContractStatus } from "#cds-models/opal/esourcing";
import cds from "@sap/cds";
import moment from "moment";
import { autoInjectable, container } from "tsyringe";
import { GeneralHTTPException } from "../exceptions/custom-exceptions";
import { I18n } from "../i18n/i18n";
import { DMSService } from "../integrations/dms-service";
import { IASUSERGROUPS, XSSCOPES } from "../literals/constants";
import Utils from "../utils/util";
import { EmailService } from "./email-service";
import { VendorService } from "./vendor-management-service";
import { UserHelperService } from "./user-helper-service";
/**
 * A helper class for contract-management handlers
 */
@autoInjectable()
export class ContractService {
    dmsService: DMSService = container.resolve(DMSService);
    userHelperService: UserHelperService = container.resolve(UserHelperService);
    emailService: EmailService = container.resolve(EmailService);
    vendorManagementService: VendorService = container.resolve(VendorService);

    /**
     * Submits a contract for approval.
     * @param contractId - The ID of the contract to be submitted.
     * @param submittingUserEmail - The user who is submitting the contract.
     * @returns A promise that resolves to a success message.
     * @throws GeneralHTTPException if the contract is not found or already submitted.
     */
    public async submitContract(contractId: string, submittingUserEmail: string): Promise<string> {
        const contract = await this.getContractById(contractId, true);
        if (contract.status_code !== ContractStatus.Draft && contract.status_code !== ContractStatus.Rejected)
            throw new GeneralHTTPException(await I18n.getTextfromi18n("CONTRACT_ALREADY_SUBMITTED"), 400);
        const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(submittingUserEmail))?.ID;
        const status = contract.isExecutedContract ? ContractStatus.Executed : ContractStatus.PendingApproval;
        await this.saveContract(contractId, { status_code: status, submittedBy_ID: loggedInUserID });
        await this.createChangeLog(
            contractId,
            loggedInUserID,
            ContractStatus.Draft,
            status,
            status === ContractStatus.Executed ? "Contract Executed" : "Contract Submitted",
            null
        );
        await this.updateVendorContractStatus(contract.vendor_ID);
        if (!contract.isExecutedContract) await this.emailService.sendContractSubmitEmail(contract);
        return await I18n.getTextfromi18n("SUCCESS_MESSAGE");
    }

    /**
     * Withdraws a contract from approval.
     * @param contractId - The ID of the contract to be submitted.
     * @param submittingUserEmail - The user who is submitting the contract.
     * @returns A promise that resolves to a success message.
     * @throws GeneralHTTPException if the contract is not found or already submitted.
     */
    public async withdrawContract(contractId: string, submittingUserEmail: string): Promise<string> {
        const contract = await this.getContractById(contractId);
        if (contract.status_code !== ContractStatus.PendingApproval)
            throw new GeneralHTTPException(await I18n.getTextfromi18n("UEXPECTED_WORKFLOW_ACTION_ERROR"), 400);
        const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(submittingUserEmail))?.ID;
        const status = ContractStatus.Draft;
        await this.saveContract(contractId, { status_code: status });
        await this.createChangeLog(contractId, loggedInUserID, contract.status_code, status, "Contract Withdrawn", null);
        await this.updateVendorContractStatus(contract.vendor_ID);
        return await I18n.getTextfromi18n("SUCCESS_MESSAGE");
    }
    /**
     * Close a contract by setting the status to Closed.
     * @param contractId - The ID of the contract to be submitted.
     * @param submittingUserEmail - The user who is submitting the contract.
     * @returns A promise that resolves to a success message.
     * @throws GeneralHTTPException if the contract is not found or already submitted.
     */
    public async closeContract(contractId: string, submittingUserEmail: string): Promise<string> {
        const contract = await this.getContractById(contractId);
        if (contract.status_code !== ContractStatus.Approved && contract.status_code !== ContractStatus.Executed)
            throw new GeneralHTTPException(await I18n.getTextfromi18n("UEXPECTED_WORKFLOW_ACTION_ERROR"), 400);
        const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(submittingUserEmail))?.ID;
        const status = ContractStatus.Closed;
        await this.saveContract(contractId, { status_code: status });
        await this.createChangeLog(contractId, loggedInUserID, contract.status_code, status, "Contract Closed", null);
        await this.updateVendorContractStatus(contract.vendor_ID);
        return await I18n.getTextfromi18n("SUCCESS_MESSAGE");
    }
    /**
     * Re-opens contract to previous status
     * @param contractId - The ID of the contract to be submitted.
     * @param submittingUserEmail - The user who is submitting the contract.
     * @returns A promise that resolves to a success message.
     * @throws GeneralHTTPException if the contract is not found or already submitted.
     */
    public async reOpenContract(contractId: string, submittingUserEmail: string): Promise<string> {
        const contract = await this.getContractById(contractId, true);
        if (contract.status_code !== ContractStatus.Closed)
            throw new GeneralHTTPException(await I18n.getTextfromi18n("UEXPECTED_WORKFLOW_ACTION_ERROR"), 400);
        const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(submittingUserEmail))?.ID;
        const changeLogs = contract.changeLogs?.sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        const lastStatusChangeLog = changeLogs?.find(
            (log: any) => log.newStatus_code !== null && log.newStatus_code !== "" && log.newStatus_code !== ContractStatus.Closed
        );
        const status = lastStatusChangeLog?.newStatus_code as string;
        if (!status) throw new GeneralHTTPException(await I18n.getTextfromi18n("CONTRACT_REOPEN_ERROR"), 500);
        await this.saveContract(contractId, { status_code: status });
        await this.createChangeLog(contractId, loggedInUserID, contract.status_code, status, "Contract Re-opened", null);
        await this.updateVendorContractStatus(contract.vendor_ID);
        return await I18n.getTextfromi18n("SUCCESS_MESSAGE");
    }
    /**
     * Executes contract.
     * @param contractId - The ID of the contract to be submitted.
     * @param submittingUserEmail - The user who is submitting the contract.
     * @returns A promise that resolves to a success message.
     * @throws GeneralHTTPException if the contract is not found or already submitted.
     */
    public async executeContract(contractId: string, submittingUserEmail: string): Promise<string> {
        const contract = await this.getContractById(contractId);
        if (contract.status_code !== ContractStatus.Approved)
            throw new GeneralHTTPException(await I18n.getTextfromi18n("UEXPECTED_WORKFLOW_ACTION_ERROR"), 400);
        const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(submittingUserEmail))?.ID;
        const status = ContractStatus.Executed;
        await this.saveContract(contractId, { status_code: status });
        await this.createChangeLog(contractId, loggedInUserID, contract.status_code, status, "Contract Executed", null);
        await this.updateVendorContractStatus(contract.vendor_ID);
        return await I18n.getTextfromi18n("SUCCESS_MESSAGE");
    }
    /**
     * Handles sourcing manager approval action approve/reject
     * @param contractId - The ID of the contract to be submitted.
     * @param submittingUserEmail - The user who is submitting the contract.
     * @param isApproved - The flag to determine if outcome was approved or rejected.
     * @param comments - Manager comments.
     * @returns A promise that resolves to a success message.
     * @throws GeneralHTTPException if the contract is not found or already submitted.
     */
    public async managerApproval(contractId: string, submittingUserEmail: string, isApproved: boolean, comments: string): Promise<string> {
        const contract = await this.getContractById(contractId, true);
        if (contract.status_code !== ContractStatus.PendingApproval)
            throw new GeneralHTTPException(await I18n.getTextfromi18n("UEXPECTED_WORKFLOW_ACTION_ERROR"), 400);
        const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(submittingUserEmail))?.ID;
        const changeLogActivityTitle = isApproved === true ? "Portfolio Manager Approved" : "Contract Rejected";
        const status: ContractStatus = isApproved === true ? ContractStatus.GMSourcingReview : ContractStatus.Rejected;
        await this.saveContract(contractId, { status_code: status });
        await this.createChangeLog(contractId, loggedInUserID, contract.status_code, status, changeLogActivityTitle, comments);
        await this.updateVendorContractStatus(contract.vendor_ID);
        //send emails
        if (status === ContractStatus.Rejected) await this.emailService.sendContractRejectedEmail(contract);
        else await this.emailService.sendContractGMSourcingReviewEmail(contract);
        return await I18n.getTextfromi18n("SUCCESS_MESSAGE");
    }
    /**
     * Handles GM Sourcing  approval action approve/reject
     * @param contractId - The ID of the contract to be submitted.
     * @param submittingUserEmail - The user who is submitting the contract.
     * @param isApproved - The flag to determine if outcome was approved or rejected.
     * @param comments - Manager comments.
     * @returns A promise that resolves to a success message.
     * @throws GeneralHTTPException if the contract is not found or already submitted.
     */
    public async gmSourcingApproval(contractId: string, submittingUserEmail: string, isApproved: boolean, comments: string): Promise<string> {
        const contract = await this.getContractById(contractId, true);
        if (contract.status_code !== ContractStatus.GMSourcingReview)
            throw new GeneralHTTPException(await I18n.getTextfromi18n("UEXPECTED_WORKFLOW_ACTION_ERROR"), 400);
        const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(submittingUserEmail))?.ID;
        const changeLogActivityTitle = isApproved === true ? "GM Sourcing Approved" : "Contract GM Sourcing Rejected";
        const status: ContractStatus = isApproved === true ? ContractStatus.Approved : ContractStatus.Rejected;
        await this.saveContract(contractId, { status_code: status });
        await this.createChangeLog(contractId, loggedInUserID, contract.status_code, status, changeLogActivityTitle, comments);
        await this.updateVendorContractStatus(contract.vendor_ID);
        //send emails
        if (status === ContractStatus.Approved) await this.emailService.sendContractApprovedEmail(contract);
        else if (status === ContractStatus.Rejected) await this.emailService.sendContractRejectedEmail(contract);
        return await I18n.getTextfromi18n("SUCCESS_MESSAGE");
    }
    /* Copies contract to a new contract except attachments
     * @param contractId - The ID of the contract to be submitted.
     * @param submittingUserEmail - The user who is submitting the contract.
     * @returns A promise that resolves to a new contract ID.
     * @throws GeneralHTTPException if the contract is not found or already submitted.
     */
    public async copyContract(contractId: string, submittingUserEmail: string) {
        const contract = await this.getContractById(contractId, true);
        const newContract = this.createCopyOfContract(contract);
        //add new fields
        newContract.copyFrom_ID = contractId;
        newContract.contractName = `Copy from ${contract.contractName}`;
        newContract.status_code = ContractStatus.Draft;
        newContract.changeLogs = [];
        const results = (await this.createContract(newContract)) as any[];
        const newContractId = [...results][0].ID;
        const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(submittingUserEmail))?.ID;
        await this.createChangeLog(newContractId, loggedInUserID, null, ContractStatus.Draft, `Contract Copied from ${contract.contractName}`, null);
        await this.updateVendorContractStatus(contract.vendor_ID);
        return newContractId;
    }
    /* Renews contract. It creates new contract
     * @param contractId - The ID of the contract to be submitted.
     * @param submittingUserEmail - The user who is submitting the contract.
     * @returns A promise that resolves to a new contract ID.
     * @throws GeneralHTTPException if the contract is not found or already submitted.
     */
    public async renewContract(contractId: string, submittingUserEmail: string): Promise<string> {
        const contract = await this.getContractById(contractId, true);
        const newContract = this.createCopyOfContract(contract);
        //add new fields
        newContract.parentContract_ID = contractId;
        newContract.contractName = `Renewal contract of ${contract.contractName}`;
        newContract.status_code = ContractStatus.Draft;
        newContract.changeLogs = [];
        const results = (await this.createContract(newContract)) as any[];
        const newContractId = [...results][0].ID;
        const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(submittingUserEmail))?.ID;
        await this.createChangeLog(
            newContractId,
            loggedInUserID,
            null,
            ContractStatus.Draft,
            `Created Renewal Contract from ${contract.contractName}`,
            null
        );
        await this.updateVendorContractStatus(contract.vendor_ID);
        return newContractId;
    }
    /* Extends contract. It creates new contract
     * @param contractId - The ID of the contract to be submitted.
     * @param submittingUserEmail - The user who is submitting the contract.
     * @returns A promise that resolves to a new contract ID.
     * @throws GeneralHTTPException if the contract is not found or already submitted.
     */
    public async extendContract(contractId: string, submittingUserEmail: string) {
        const contract = await this.getContractById(contractId, true);
        const newContract = this.createCopyOfContract(contract);
        //add new fields
        newContract.parentContract_ID = contractId;
        newContract.contractName = `Extension contract of ${contract.contractName}`;
        newContract.status_code = ContractStatus.Draft;
        newContract.changeLogs = [];
        const results = (await this.createContract(newContract)) as any[];
        const newContractId = [...results][0].ID;
        const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(submittingUserEmail))?.ID;
        await this.createChangeLog(
            newContractId,
            loggedInUserID,
            null,
            ContractStatus.Draft,
            `Created Extension Contract from ${contract.contractName}`,
            null
        );
        await this.updateVendorContractStatus(contract.vendor_ID);
        return newContractId;
    }

    /**
     * Deletes all contract attachments
     * @param contractId - The ID of the contract to be submitted.
     * @param email - The email of the user who created the change log.
     */
    public async deleteAllContractAttachments(contractId: string) {
        const contract = await this.getContractById(contractId, true);
        if (!contract.documents?.length) return;
        const { ContractReferenceDocuments, Attachments } = cds.entities("opal.esourcing");
        for (const document of contract.documents) {
            if (document?.attachment?.dmsID) await this.dmsService.deleteDocument(document.attachment.dmsID);
            if (document.attachment_ID) await DELETE.from(Attachments).byKey(document.attachment_ID);
            await DELETE.from(ContractReferenceDocuments).byKey(document.ID);
        }
    }

    /**
     * Checks if the logged-in user is either an admin or a contract approver.
     *
     * @param jwt - The JSON Web Token (JWT) containing user information, including client ID and scopes.
     * @returns A promise that resolves to `true` if the user is an admin or a contract approver (L1 or L2), otherwise `false`.
     */
    public async checkLoggedInUserIsAdminOrApprover(jwt: any): Promise<boolean> {
        const clientId = jwt.clientId?.replace("sb-", "");
        const userScopes: string[] = jwt.scopes;
        const isAdminUser = userScopes.includes(`${clientId}.${XSSCOPES.VENDOR_MANAGER}`);
        const isContractApporover =
            userScopes.includes(`${clientId}.${XSSCOPES.CONTRACT_APPROVER_L1}`) ||
            userScopes.includes(`${clientId}.${XSSCOPES.CONTRACT_APPROVER_L2}`);
        return isAdminUser || isContractApporover;
    }

    /**
     * Filters contracts based on user permissions and confidentiality.
     * @param contracts - The list of contracts to be filtered.
     * @param userId - The ID of the user to filter contracts for.
     * @returns A promise that resolves to the filtered list of contracts.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async filterContractsByUser(contracts: Contract[], userId: string): Promise<Contract[]> {
        const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(userId))?.ID;
        //If the contract is confidential, then if the logged in user is not the created by user, then filter out the contract,
        //  and if the user is not the stakeholder, then filter out the contract
        if (contracts.length === 0) return [];
        const filteredContracts = contracts.filter((contract) => {
            if (
                contract.isConfidential &&
                !(contract.createdBy === userId || contract.stakeholders?.some((stakeholder) => stakeholder.user_ID === loggedInUserID))
            ) {
                return false;
            }
            return true;
        });
        return filteredContracts;
    }

    /**
     * Enriches the contract data with additional information.
     * @param contract - The contract to be enriched.
     */
    public async enrichContractData(contract: Contract) {
        if (!contract) return;
        contract.businessUnitKeys = contract.businessUnits?.map((b) => b.code as string)?.join(",") ?? "";
        contract.regionsKeys = contract.regions?.map((r) => r.code as string)?.join(",") ?? "";
        contract.procurementCategoryKeys = contract.procurementCategories?.map((p) => p.code as string)?.join(",") ?? "";
        contract.portfolioCategoryKeys = contract.portfolioCategories?.map((po) => po.code as string)?.join(",") ?? "";
        contract.sitesKeys = contract.sites?.map((s) => s.code as string)?.join(",") ?? "";
        contract.approvers = await this.getAssignedToInfo(contract);
        contract.assignedToTeam = contract?.approvers?.find((approver) => approver.active === true)?.code ?? "";
    }

    /**
     * Handles daily tasks for contract management.
     */

    public async handleDailyTasks() {
        await this.markContractsAsExpired();
        await this.sendContractsExpiredEmails();
        await this.sendContractsExpiringEmails();
    }

    /**
     * Marks contracts as expired if expiration date is today.
     */
    public async markContractsAsExpired() {
        const db = await cds.connect.to("db");
        const { Contracts } = db.entities("opal.esourcing");
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 1);
        const query = SELECT.from(Contracts).where({ expirationDate: { "<": moment(futureDate).format("YYYY-MM-DD") } });

        const contracts = await cds.run(query);

        // Get contracts status is Expiring and Executed
        const filteredContracts = contracts.filter(
            (contract: Contract) => contract.status_code == ContractStatus.Expiring || contract.status_code == ContractStatus.Executed
        );
        for (const contract of filteredContracts) {
            await this.saveContract(contract.ID, { status_code: ContractStatus.Expired });
            await this.createChangeLog(contract.ID, "System", contract.status_code, ContractStatus.Expired, "Marked Contract as Expired", null);
        }
    }

    /**
     * Sends email to stakeholders for contracts expired today.
     */
    public async sendContractsExpiredEmails() {
        const db = await cds.connect.to("db");
        const { Contracts } = db.entities("opal.esourcing");
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        yesterday.setHours(0, 0, 0, 0);
        const expiredContracts = await cds.run(
            SELECT.from(Contracts)
                .where({ expirationDate: moment(yesterday).format("YYYY-MM-DD") })
                .columns(["ID"])
        );
        for (const contract of expiredContracts) {
            const expiredContract = await this.getContractById(contract.ID, true);
            await this.emailService.sendContractExpiredEmail(expiredContract);
        }
    }
    /**
     * Sends email to stakeholders for contracts expiring in 90 days.
     */
    public async sendContractsExpiringEmails() {
        const db = await cds.connect.to("db");
        const { Contracts } = db.entities("opal.esourcing");
        const futureDate = new Date();
        futureDate.setDate(futureDate.getDate() + 90);
        const contracts = await cds.run(
            SELECT.from(Contracts)
                .where({ expirationDate: { "<": moment(futureDate).format("YYYY-MM-DD") }, status_code: ContractStatus.Executed })
                .columns(["ID", "expirationDate", "status_code"])
        );

        for (const contract of contracts) {
            const expiringContract = await this.getContractById(contract.ID, true);
            await this.saveContract(contract.ID, { status_code: ContractStatus.Expiring });
            await this.emailService.sendContractExpiringEmail(expiringContract);
        }
    }

    /**
     * Creates a change log entry for a contract.
     * @param contractId - The ID of the contract to be submitted.
     * @param email - The email of the user who created the change log.
     */
    public async createInitialChangeLog(contractId: string, email: string) {
        await this.createChangeLog(contractId, email, null, ContractStatus.Draft, "Contract Created", null);
    }
    /**
     * Method to check what contract actons are allowed.
     * @param contractId - The ID of the contract to be submitted.
     * @param jwt - User token req.user.tokenInfo
     * @returns Promise<ContractPermissions>
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async getContractPermissions(contractId: string, jwt: any): Promise<ContractPermissions> {
        const userScopes: string[] = jwt.scopes;
        const clientId = jwt.clientId?.replace("sb-", "");
        const isViewOnlyUser = userScopes.includes(`${clientId}.${XSSCOPES.CONTRACT_VIEWER}`);
        if (isViewOnlyUser || !contractId) {
            return {
                updatesAllowed: !isViewOnlyUser,
                deleteAllowed: !isViewOnlyUser,
                approveAllowed: !isViewOnlyUser,
                rejectAllowed: !isViewOnlyUser,
                withdrawAllowed: !isViewOnlyUser,
                closeAllowed: !isViewOnlyUser,
                reopenAllowed: !isViewOnlyUser,
                executionAllowed: !isViewOnlyUser,
                copyAllowed: !isViewOnlyUser,
                renewAllowed: !isViewOnlyUser,
                extendAllowed: !isViewOnlyUser,
                createAllowed: !isViewOnlyUser,
                editAllowed: !isViewOnlyUser
            };
        }
        const contract = await this.getContractById(contractId);

        const approveAllowed =
            (contract.status_code === ContractStatus.PendingApproval && userScopes.includes(`${clientId}.${XSSCOPES.CONTRACT_APPROVER_L1}`)) ||
            (contract.status_code === ContractStatus.GMSourcingReview && userScopes.includes(`${clientId}.${XSSCOPES.CONTRACT_APPROVER_L2}`));

        return {
            createAllowed: true,
            editAllowed: true,
            updatesAllowed:
                (contract.isMigrated && contract.status_code !== ContractStatus.Closed) ||
                contract.status_code === ContractStatus.Draft ||
                contract.status_code === ContractStatus.PendingApproval ||
                contract.status_code === ContractStatus.Rejected,
            deleteAllowed: contract.status_code === ContractStatus.Draft,
            approveAllowed: approveAllowed,
            rejectAllowed: approveAllowed,
            withdrawAllowed: contract.status_code === ContractStatus.PendingApproval,
            closeAllowed: contract.status_code === ContractStatus.Approved || contract.status_code === ContractStatus.Executed,
            reopenAllowed: contract.status_code === ContractStatus.Closed,
            executionAllowed: contract.status_code === ContractStatus.Approved,
            copyAllowed: contract.status_code !== ContractStatus.Draft,
            renewAllowed:
                contract.status_code === ContractStatus.Approved ||
                contract.status_code === ContractStatus.Executed ||
                contract.status_code === ContractStatus.Expired,
            extendAllowed:
                contract.status_code === ContractStatus.Approved ||
                contract.status_code === ContractStatus.Executed ||
                contract.status_code === ContractStatus.Expired
        };
    }
    /**
     * Creates a change log entry for a contract submission.
     * @param contractId - The ID of contract for which to create a change log.
     * @param submittingUserID - The ID of the user who created the change log.
     * @param lastStatus - The last status of the contract.
     * @param newStatus - The new status of the contract.
     * @param action - The action title for change log e.g. Contract Created.
     * @param notes - Any note to log such as rejection comments.
     */
    public async createChangeLog(
        contractId: string,
        submittingUserID: string,
        lastStatus: string | null,
        newStatus: string | null,
        action: string,
        notes?: string | null
    ) {
        const changeLog: ContractChangeLog = {
            contract_ID: contractId,
            user_ID: submittingUserID,
            lastStatus_code: lastStatus,
            newStatus_code: newStatus,
            actionTitle: action,
            notes: notes
        };
        const db = await cds.connect.to("db");
        const { ContractChangeLog } = db.entities("opal.esourcing");
        await cds.run(INSERT.into(ContractChangeLog).entries(changeLog));
    }
    /**
     * Handles the event after a contract is created.
     * @param contractId - The ID of the newly created contract.
     */
    public async onAfterCreateContract(contractId: string) {
        const contract = await this.getContractById(contractId, true);
        this.updateVendorContractStatus(contract.vendor_ID);
    }
    /**
     * Updates the contract status of a vendor.
     * @param vendorId - The ID of the vendor whose contract status needs to be updated.
     */
    public async updateVendorContractStatus(vendorId: string | undefined) {
        if (!vendorId) return;
        const { Vendors } = cds.entities("opal.esourcing");
        const vendor = await SELECT.one.from(Vendors).where({ ID: vendorId });
        this.vendorManagementService.setVendorContractStatus(vendor);
    }
    /**
     * Retrieves a contract by its ID.
     * @param contractId - The ID of the contract to retrieve.
     * @param expandAll - flag to determine if expand on associations is required.
     * @returns A promise that resolves to the contract.
     * @throws GeneralHTTPException if the contract is not found.
     */
    private async getContractById(contractId: string, expandAll: boolean = false): Promise<Contract> {
        const { Contracts } = cds.entities("opal.esourcing");
        const query = SELECT.one.from(Contracts).where({ ID: contractId });
        if (expandAll) {
            query.columns((c) => {
                c("*");
                c.sites((s: any) => {
                    s("*");
                });
                c.procurementCategories((p: any) => {
                    p("*");
                });
                c.portfolioCategories((po: any) => {
                    po("*");
                });
                c.businessUnits((b: any) => {
                    b("*");
                });
                c.regions((r: any) => {
                    r("*");
                });
                c.documents((d: any) => {
                    d("*");
                    d.attachment((a: any) => {
                        a("*");
                    });
                });
                c.changeLogs((l: any) => {
                    l("*");
                });
                c.stakeholders((k: any) => {
                    k("*");
                    k.user((u: any) => {
                        u("*");
                    });
                });
                c.vendor((v: any) => {
                    v("*");
                });
            });
        }
        const contract = (await cds.run(query)) as Contract;
        if (!contract) throw new GeneralHTTPException(await I18n.getTextfromi18n("CONTRACT_NOT_FOUND"), 404);
        return contract;
    }
    /**
     * Create an entry into contracts table
     * @param contract - Payload to create contract
     * @returns Returns promise with success response.
     */
    private async createContract(contract: Contract) {
        const { Contracts } = cds.entities("opal.esourcing");
        return await cds.run(INSERT.into(Contracts).entries([contract]));
    }

    /**
     * Retrieves the approvers for a given contract.
     * @param contract - The contract for which to retrieve approvers.
     * @returns A promise that resolves to a list of approvers.
     * @throws GeneralHTTPException if the contract is not found.
     */
    private async getAssignedToInfo(contract: Contract) {
        if (!contract) throw new GeneralHTTPException(await I18n.getTextfromi18n("CONTRACT_NOT_FOUND"), 404);
        let isWithSourcingTeam = false,
            isWithPortfolioManager = false,
            isWithGMSourcing = false;
        if (contract.status_code === ContractStatus.PendingApproval) isWithPortfolioManager = true;
        else if (contract.status_code === ContractStatus.GMSourcingReview) isWithGMSourcing = true;
        else isWithSourcingTeam = true;
        const approvers = [
            { code: IASUSERGROUPS.SOURCING_TEAM.ID, description: IASUSERGROUPS.SOURCING_TEAM.DISPLAYNAME, active: isWithSourcingTeam },
            { code: IASUSERGROUPS.SOURCING_MGR.ID, description: IASUSERGROUPS.SOURCING_MGR.DISPLAYNAME, active: isWithPortfolioManager },
            { code: IASUSERGROUPS.GM_SOURCING.ID, description: IASUSERGROUPS.GM_SOURCING.DISPLAYNAME, active: isWithGMSourcing }
        ];
        return approvers;
    }
    /**
     * Saves contract data
     * @param contractId - The ID of contract
     * @param contractData - Data to save
     */
    private async saveContract(contractId: string, contractData: Contract) {
        const db = await cds.connect.to("db");
        const { Contracts } = db.entities("opal.esourcing");
        await cds.run(UPDATE(Contracts).set(contractData).where({ ID: contractId }));
    }
    /**
     * Checks if legal review required for a contract
     * @param contract - Contract to check
     * @returns boolean flag
     */
    private isLegalReviewRequired(contract: Contract) {
        return contract.isOpalPrecedent === false && contract.isDepartureFromOpalPrecedent === true;
    }
    /**
     * Creates a copy of given contract
     * @param contract Contract to copy
     * @returns New contract object
     */
    private createCopyOfContract(contract: Contract) {
        const newContract = Utils.deepClone(contract);
        //delete unwanted fields
        delete newContract.ID;
        delete newContract.documents;
        delete newContract.changeLogs;
        delete newContract.createdAt;
        delete newContract.createdBy;
        delete newContract.modifiedAt;
        delete newContract.modifiedBy;
        newContract.stakeholders = contract.stakeholders?.map((stakeholder) => {
            return { user_ID: stakeholder.user_ID };
        });
        newContract.sites = contract.sites?.map((site) => {
            return { code: site.code, description: site.description };
        });
        newContract.businessUnits = contract.businessUnits?.map((bs) => {
            return { code: bs.code };
        });
        newContract.regions = contract.regions?.map((region) => {
            return { code: region.code };
        });
        return newContract;
    }
}
