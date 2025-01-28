import cds, { Request } from "@sap/cds";

import { ManageMasterDataHelper } from "../services/admin-master-data-helper";

/**
 * Service class to manage master data operations.
 * Extends cds.ApplicationService to handle custom business logic.
 */
class ManageMasterDataService extends cds.ApplicationService {
    /**
     * Initializes service handlers for importing and managing master data.
     * Sets up event handlers for bulk imports and CRUD operations on MasterData.
     */
    init() {
        /**
         * Handles bulk import of master data.
         * @param req - The incoming request object containing data and user information.
         */
        this.on("importBulk", async (req: Request) => {
            await ManageMasterDataHelper.upsertMasterData(req.data, req.user.id);
        });

        /**
         * Handles CREATE and UPDATE operations for the MasterData entity.
         * @param req - The incoming request object containing data and user information.
         */
        this.on(["CREATE", "UPDATE"], "MasterData", async (req: Request) => {
            await ManageMasterDataHelper.upsertMasterData(req.data, req.user.id);
        });

        return super.init();
    }
}
module.exports = {
    ManageMasterDataService
};
