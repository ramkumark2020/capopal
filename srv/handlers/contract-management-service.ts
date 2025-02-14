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
