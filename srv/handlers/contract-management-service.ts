import { ContractStatus } from "#cds-models/opal/esourcing";
import cds, { Request } from "@sap/cds";
import { container } from "tsyringe";
import { GenericErrorHandler } from "../exceptions/generic-error-handler";
import { IASUSERGROUPS } from "../literals/constants";
import { AttachmentService } from "../services/attachment-service";
import { ContractService } from "../services/contract-management-service";
import { UserHelperService } from "../services/user-helper-service";

export class ContractManagementService extends cds.ApplicationService {
    attachmentService: AttachmentService = container.resolve(AttachmentService);
    contractService: ContractService = container.resolve(ContractService);
    userHelperService: UserHelperService = container.resolve(UserHelperService);

    init() {
        this.on("READ", "SitesVH", async (req: Request) => {
            const SAPGatewayService = await cds.connect.to("sap_gateway");
            return await SAPGatewayService.run(req.query);
        });

        this.before("DELETE", "Contracts", async (req: Request) => {
            await this.contractService.deleteAllContractAttachments(req.data?.ID);
        });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.after("READ", "Contracts", async (data: any) => {
            this.contractService.enrichContractData(data?.[0]);
        });

        this.on("READ", "ContractsOverview", async (req, next) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const user = req.user as any;
            const isAdminOrApprover = await this.contractService.checkLoggedInUserIsAdminOrApprover(user?.tokenInfo);
            if (!isAdminOrApprover) {
                if (req.query?.SELECT) {
                    req.query.SELECT.limit = { rows: { val: 1000 }, offset: { val: 0 } };
                }
            }
            const data = await next();
            if (isAdminOrApprover) return data;
            /** Filter the results based on the User Role and Contract confidentiality*/
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const resultSet: any = await this.contractService.filterContractsByUser(data, req.user.id);
            if (req.query?.SELECT?.count === true) resultSet.$count = resultSet.length;
            return resultSet;
        });

        this.after("CREATE", "Contracts", async (data, req) => {
            const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(req.user.id))?.ID;
            await this.contractService.createChangeLog(data?.ID, loggedInUserID, null, ContractStatus.Draft, "Contract Created", null);
            await this.contractService.onAfterCreateContract(data?.ID);
        });

        this.after("UPDATE", "Contracts", async (data, req) => {
            const loggedInUserID = (await this.userHelperService.getHanaUserByEmail(req.user.id))?.ID;
            await this.contractService.createChangeLog(data?.ID, loggedInUserID, null, null, "Contract Details Updated", null);
            await this.contractService.onAfterCreateContract(data?.ID);
        });

        this.on("READ", "AssignedToTeamVH", async () => {
            return [
                { code: IASUSERGROUPS.SOURCING_TEAM.ID, description: IASUSERGROUPS.SOURCING_TEAM.DISPLAYNAME },
                { code: IASUSERGROUPS.SOURCING_MGR.ID, description: IASUSERGROUPS.SOURCING_MGR.DISPLAYNAME },
                { code: IASUSERGROUPS.GM_SOURCING.ID, description: IASUSERGROUPS.GM_SOURCING.DISPLAYNAME }
            ];
        });

        this.on("getActionPermissions", async (req: Request) => {
            try {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const user = req.user as any;
                return await this.contractService.getContractPermissions(req.data?.contractId, user?.tokenInfo);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });

        this.on("copy", async (req: Request) => {
            try {
                return await this.contractService.copyContract(req.params?.[0] as string, req.user.id);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });

        this.on("renew", async (req: Request) => {
            try {
                return await this.contractService.renewContract(req.params?.[0] as string, req.user.id);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });

        this.on("extendContract", async (req: Request) => {
            try {
                return await this.contractService.extendContract(req.params?.[0] as string, req.user.id);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });

        this.on("submit", async (req: Request) => {
            try {
                return await this.contractService.submitContract(req.params?.[0] as string, req.user.id);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });

        this.on("withdraw", async (req: Request) => {
            try {
                return await this.contractService.withdrawContract(req.params?.[0] as string, req.user.id);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });

        this.on("close", async (req: Request) => {
            try {
                return await this.contractService.closeContract(req.params?.[0] as string, req.user.id);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });

        this.on("reopen", async (req: Request) => {
            try {
                return await this.contractService.reOpenContract(req.params?.[0] as string, req.user.id);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });

        this.on("execute", async (req: Request) => {
            try {
                return await this.contractService.executeContract(req.params?.[0] as string, req.user.id);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });

        this.on("sourcingManagerApproval", async (req: Request) => {
            try {
                return await this.contractService.managerApproval(req.params?.[0] as string, req.user.id, req.data.isApproved, req.data.comment);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
        });

        this.on("gmSourcingApproval", async (req: Request) => {
            try {
                return await this.contractService.gmSourcingApproval(req.params?.[0] as string, req.user.id, req.data.isApproved, req.data.comment);
            } catch (error) {
                GenericErrorHandler.handleError(error);
            }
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
