import cds, { Request } from "@sap/cds";

export class ContractManagementService extends cds.ApplicationService {
    init() {
        this.on("READ", "SitesVH", async (req: Request) => {
            const SAPGatewayService = await cds.connect.to("sap_gateway");
            return await SAPGatewayService.run(req.query);
        });
        return super.init();
    }
}
