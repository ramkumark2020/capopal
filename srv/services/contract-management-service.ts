import { Contract } from "#cds-models/ContractManagementService";
import { ContractStatus } from "#cds-models/opal/esourcing";
import cds from "@sap/cds";
import { GeneralHTTPException } from "srv/exceptions/custom-exceptions";
import { autoInjectable, container } from "tsyringe";
import { I18n } from "../i18n/i18n";
import { DMSService } from "../integrations/dms-service";
import { GraphService } from "../integrations/graph-service";
import { UserManagementHelperService } from "./user-management-service";
/**
 * A helper class for contract-management handlers
 */
@autoInjectable()
export class ContractService {
    dmsService: DMSService = container.resolve(DMSService);
    graphService: GraphService = container.resolve(GraphService);
    userService: UserManagementHelperService = container.resolve(UserManagementHelperService);

    public async submitContract(contractID: string, submittingUser: string): Promise<string> {
        const contract = (await cds.run(SELECT.one.from(Contract).where({ ID: contractID }))) as Contract;
        if (!contract) throw new GeneralHTTPException(await I18n.getTextfromi18n("CONTRACT_NOT_FOUND"), 404);
        if (contract.status_code !== ContractStatus.Draft)
            throw new GeneralHTTPException(await I18n.getTextfromi18n("CONTRACT_ALREADY_SUBMITTED"), 400);
        const status = contract.isExecutedContract ? ContractStatus.Executed : ContractStatus.PendingApproval;
        const submitter = await this.userService.getHanaUserByEmail(submittingUser);
        await cds.run(UPDATE(Contract).set({ status_code: status, submittedBy_ID: submitter?.ID }).where({ ID: contractID }));
        return I18n.getTextfromi18n("CONTRACT_SUBMITTED_SUCCESSFULLY");
    }
}
