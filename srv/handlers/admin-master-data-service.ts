import cds, { Request } from "@sap/cds";

import { ManageMasterDataHelper } from "../services/admin-master-data-helper";
import { GenericErrorHandler } from "../exceptions/generic-error-handler";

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
         * Handles Master Template dummy read
         * @param req - The incoming request object containing data and user information.
         */
        this.on("MasterDataUpload", async () => {
            return {
                id: "1",
                dummy: "Excel upload"
            };
        });
        /**
         * Handles  UPDATE operations for the MasterData entity.
         * @param req - The incoming request object containing data and user information.
         */
        this.on("UPDATE", "MasterDataUpload", async (req: Request) => {
            await ManageMasterDataHelper.upsertMasterData(req);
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
            try {
                await ManageMasterDataHelper.updateQuestionnaireMasterData(req);
            } catch (oError) {
                await GenericErrorHandler.handleError(oError, req);
            }
        });

        return super.init();
    }
}
module.exports = {
    ManageMasterDataService
};
