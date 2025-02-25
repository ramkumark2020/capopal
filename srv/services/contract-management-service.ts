import { Contract } from "#cds-models/ContractManagementService";
import { ContractChangeLog, ContractChangeLogAction, ContractStatus } from "#cds-models/opal/esourcing";
import cds from "@sap/cds";
import { autoInjectable, container } from "tsyringe";
import { GeneralHTTPException } from "../exceptions/custom-exceptions";
import { I18n } from "../i18n/i18n";
import { DMSService } from "../integrations/dms-service";
import { GraphService } from "../integrations/graph-service";
import { IASUSERGROUPS } from "../literals/constants";
import { UserManagementHelperService } from "./user-management-service";
/**
 * A helper class for contract-management handlers
 */
@autoInjectable()
export class ContractService {
    dmsService: DMSService = container.resolve(DMSService);
    graphService: GraphService = container.resolve(GraphService);
    userManagement: UserManagementHelperService = container.resolve(UserManagementHelperService);

    readonly contractAmountThreshold = 500000;

    /**
     * Submits a contract for approval or execution.
     * @param contractID - The ID of the contract to be submitted.
     * @param submittingUser - The user who is submitting the contract.
     * @returns A promise that resolves to a success message.
     * @throws GeneralHTTPException if the contract is not found or already submitted.
     */
    public async submitContract(contractID: string, submittingUser: string): Promise<string> {
        const contract = await this.getContractById(contractID);
        if (contract.status_code !== ContractStatus.Draft)
            throw new GeneralHTTPException(await I18n.getTextfromi18n("CONTRACT_ALREADY_SUBMITTED"), 400);
        const db = await cds.connect.to("db");
        const { Contracts } = db.entities("opal.esourcing");
        const status = contract.isExecutedContract ? ContractStatus.Executed : ContractStatus.PendingApproval;
        await cds.run(UPDATE(Contracts).set({ status_code: status, submittedBy_ID: submittingUser }).where({ ID: contractID }));
        await this.createSubmitChangeLog(contract, submittingUser, status);
        return await I18n.getTextfromi18n("CONTRACT_SUBMITTED_SUCCESS_MSG");
    }

    /**
     * Enriches the contract data with additional information.
     * @param contract - The contract to be enriched.
     */
    public async enrichContractData(contract: Contract) {
        if (!contract) return;
        //Assuming read by key is called
        contract.businessUnitKeys = contract.businessUnits?.map((b) => b.code as string)?.join(",") ?? "";
        contract.regionsKeys = contract.regions?.map((r) => r.code as string)?.join(",") ?? "";
        contract.sitesKeys = contract.sites?.map((s) => s.code as string)?.join(",") ?? "";
        contract.approvers = await this.getContractApprovers(contract);
    }

    /**
     * Retrieves the approvers for a given contract.
     * @param contract - The contract for which to retrieve approvers.
     * @returns A promise that resolves to a list of approvers.
     * @throws GeneralHTTPException if the contract is not found.
     */
    private async getContractApprovers(contract: Contract) {
        if (!contract) throw new GeneralHTTPException(await I18n.getTextfromi18n("CONTRACT_NOT_FOUND"), 404);
        if (contract?.isExecutedContract) return [{ code: IASUSERGROUPS.SOURCING_TEAM.ID, description: IASUSERGROUPS.SOURCING_TEAM.DISPLAYNAME }];
        const approvers = [{ code: IASUSERGROUPS.SOURCING_MGR.ID, description: IASUSERGROUPS.SOURCING_MGR.DISPLAYNAME }];
        if ((contract?.contractValue ?? 0) > this.contractAmountThreshold)
            approvers.push({ code: IASUSERGROUPS.LEGAL_TEAM.ID, description: IASUSERGROUPS.LEGAL_TEAM.DISPLAYNAME });
        return approvers;
    }

    /**
     * Creates a change log entry for a contract.
     * @param contract - The contract for which to create a change log.
     * @param email - The email of the user who created the change log.
     */
    public async createInitialChangeLog(contractID: string, email: string) {
        const changeLog: ContractChangeLog = {
            contract_ID: contractID,
            user_ID: (await this.userManagement.getHanaUserByEmail(email))?.ID,
            action: ContractChangeLogAction.CREATED,
            newStatus_code: ContractStatus.Draft,
            actionTitle: "Contract Created",
            notes: null
        };
        await this.createChangeLog(changeLog);
    }

    /**
     * Creates a change log entry for a contract submission.
     * @param contract - The contract for which to create a change log.
     * @param email - The email of the user who created the change log.
     * @param newStatusCode - The new status of the contract.
     */
    private async createSubmitChangeLog(contract: Contract, email: string, newStatusCode: string) {
        const changeLog: ContractChangeLog = {
            contract_ID: contract.ID,
            user_ID: (await this.userManagement.getHanaUserByEmail(email))?.ID,
            action: ContractChangeLogAction.CREATED,
            lastStatus_code: ContractStatus.Draft,
            newStatus_code: newStatusCode,
            actionTitle: newStatusCode === ContractStatus.Executed ? "Contract Executed" : "Contract Submitted",
            notes: null
        };
        await this.createChangeLog(changeLog);
    }

    /**
     * Creates a change log entry for a contract.
     * @param changeLog - The change log entry to be created
     */
    private async createChangeLog(changeLog: ContractChangeLog) {
        const db = await cds.connect.to("db");
        const { ContractChangeLog } = db.entities("opal.esourcing");
        await cds.run(INSERT.into(ContractChangeLog).entries(changeLog));
    }

    /**
     * Retrieves a contract by its ID.
     * @param contractID - The ID of the contract to retrieve.
     * @returns A promise that resolves to the contract.
     * @throws GeneralHTTPException if the contract is not found.
     */
    private async getContractById(contractID: string): Promise<Contract> {
        const contract = (await cds.run(SELECT.one.from(Contract).where({ ID: contractID }))) as Contract;
        if (!contract) throw new GeneralHTTPException(await I18n.getTextfromi18n("CONTRACT_NOT_FOUND"), 404);
        return contract;
    }
}
