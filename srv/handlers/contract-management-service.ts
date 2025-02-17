import { Contract } from "#cds-models/ContractManagementService";
import cds, { Request } from "@sap/cds";
import { container } from "tsyringe";
import { IASUSERGROUPS } from "../literals/constants";
import { AttachmentService } from "../services/attachment-service";
export class ContractManagementService extends cds.ApplicationService {
    attachmentService: AttachmentService = container.resolve(AttachmentService);

    init() {
        this.on("READ", "PlantVH", async (req: Request) => {
            const SAPGatewayService = await cds.connect.to("sap_gateway");
            return await SAPGatewayService.run(req.query);
        });

        this.after("READ", "Contracts", async (data: Array<Contract>) => {
            if (data?.length === 1) {
                //Assuming read by key is called
                data[0].businessUnitKeys = data[0].businessUnits?.map((b) => b.code as string)?.join(",") ?? "";
                data[0].regionsKeys = data[0].regions?.map((r) => r.code as string)?.join(",") ?? "";
                data[0].sitesKeys = data[0].sites?.map((s) => s.code as string)?.join(",") ?? "";
                data[0].consequentialLosssPartiesKeys = data[0].consequentialLosssParties?.map((c) => c.code as string)?.join(",") ?? "";
            }
        });

        this.before("UPDATE", "Contracts", async (req: Request) => {
            const data = req.data as Contract;
            data.businessUnits = data.businessUnitKeys?.split(",")?.map((b) => ({ code: b })) || [];
            data.regions = data.regionsKeys?.split(",")?.map((r) => ({ code: r })) || [];
            data.sites = data.sitesKeys?.split(",")?.map((s) => ({ code: s })) || [];
            data.consequentialLosssParties = data.consequentialLosssPartiesKeys?.split(",")?.map((c) => ({ code: c })) || [];
        });

        this.on("READ", "AssignedToTeamVH", async () => {
            return [
                { code: IASUSERGROUPS.SOURCING_TEAM.ID, description: IASUSERGROUPS.SOURCING_TEAM.DISPLAYNAME },
                { code: IASUSERGROUPS.SOURCING_MGR.ID, description: IASUSERGROUPS.SOURCING_MGR.DISPLAYNAME },
                { code: IASUSERGROUPS.LEGAL_TEAM.ID, description: IASUSERGROUPS.LEGAL_TEAM.DISPLAYNAME }
            ];
        });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.on("READ", "Attachments", async (req: Request, next: any) => {
            return await this.attachmentService.handleAttachmentRead(req, next);
        });
        this.on("DELETE", "Attachments", async (req: Request) => {
            return await this.attachmentService.handleAttachmentDelete(req);
        });
        this.on("UPDATE", "Attachments", async (req: Request) => {
            return await this.attachmentService.handleAttachmentCreateInDMS(req);
        });
        return super.init();
    }
}
