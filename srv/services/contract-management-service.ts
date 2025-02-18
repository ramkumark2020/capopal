import { Contract } from "#cds-models/ContractManagementService";
import { ContractStatus } from "#cds-models/opal/esourcing";
import cds from "@sap/cds";
import { autoInjectable, container } from "tsyringe";
import { GeneralHTTPException } from "../exceptions/custom-exceptions";
import { I18n } from "../i18n/i18n";
import { DMSService } from "../integrations/dms-service";
import { GraphService } from "../integrations/graph-service";
/**
 * A helper class for contract-management handlers
 */
@autoInjectable()
export class ContractService {
    dmsService: DMSService = container.resolve(DMSService);
    graphService: GraphService = container.resolve(GraphService);

    public async submitContract(contractID: string, submittingUser: string): Promise<string> {
        const contract = (await cds.run(SELECT.one.from(Contract).where({ ID: contractID }))) as Contract;
        if (!contract) throw new GeneralHTTPException(await I18n.getTextfromi18n("CONTRACT_NOT_FOUND"), 404);
        if (contract.status_code !== ContractStatus.Draft)
            throw new GeneralHTTPException(await I18n.getTextfromi18n("CONTRACT_ALREADY_SUBMITTED"), 400);
        const db = await cds.connect.to("db");
        const { Contracts } = db.entities("opal.esourcing");
        const status = contract.isExecutedContract ? ContractStatus.Executed : ContractStatus.PendingApproval;
        await cds.run(UPDATE(Contracts).set({ status_code: status, submittedBy_ID: submittingUser }).where({ ID: contractID }));
        return await I18n.getTextfromi18n("CONTRACT_SUBMITTED_SUCCESS_MSG");
    }
}
