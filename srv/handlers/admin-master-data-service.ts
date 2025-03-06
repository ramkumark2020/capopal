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

        /**
         * Handles Questionnaire Template dummy read
         * @param req - The incoming request object containing data and user information.
         */
        this.on("QuestionnaireMasterData", async () => {
            return {
                id: "1",
                dummy: "Excel upload"
            };
        });

        /**
         * Handles  UPDATE operations for the QuestionnaireMasterData entity.
         * @param req - The incoming request object containing data and user information.
         */
        this.on("UPDATE", "QuestionnaireMasterData", async (req: Request) => {
            await ManageMasterDataHelper.updateQuestionnaireMasterData(req);
        });

        return super.init();
    }
}
module.exports = {
    ManageMasterDataService
};
