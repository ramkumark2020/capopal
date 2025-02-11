import cds, { Request } from "@sap/cds";
import { IASUSERGROUPS } from "../literals/constants";

export class ContractManagementService extends cds.ApplicationService {
    init() {
        this.on("READ", "PlantVH", async (req: Request) => {
            const SAPGatewayService = await cds.connect.to("sap_gateway");
            return await SAPGatewayService.run(req.query);
        });

        this.on("READ", "AssignedToTeamVH", async () => {
            return [
                { code: IASUSERGROUPS.SOURCING_TEAM.ID, description: IASUSERGROUPS.SOURCING_TEAM.DISPLAYNAME },
                { code: IASUSERGROUPS.SOURCING_MGR.ID, description: IASUSERGROUPS.SOURCING_MGR.DISPLAYNAME },
                { code: IASUSERGROUPS.LEGAL_TEAM.ID, description: IASUSERGROUPS.LEGAL_TEAM.DISPLAYNAME }
            ];
        });
        return super.init();
    }
}
