import cds, { Request } from "@sap/cds";

import { ManageMasterDataHelper } from "../services/admin-master-data-helper";
class ManageMasterDataService extends cds.ApplicationService {
    init() {
        this.on("importBulk", async (req: Request) => {
            await ManageMasterDataHelper.upsertMasterData(req.data, req.user.id);
        });

        this.on(["CREATE", "UPDATE"], "MasterData", async (req: Request) => {
            await ManageMasterDataHelper.upsertMasterData(req.data, req.user.id);
        });

        return super.init();
    }
}
module.exports = {
    ManageMasterDataService
};
