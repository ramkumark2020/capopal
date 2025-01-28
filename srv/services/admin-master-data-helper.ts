import * as cds from "@sap/cds";
import logger from "cf-nodejs-logging-support";
/**
 * Interface representing the payload for master data operations.
 */
interface MasterDataPayload {
    /**
     * Data to be upserted. Can be a single record or an array of records.
     */
    data: Record<string, unknown> | Array<Record<string, unknown>>;
}
/**
 * Abstract class containing static method to upsert master data.
 * Provides a utility function to handle insertion or update of master data entries.
 */
export abstract class ManageMasterDataHelper {
    /**
     * Upserts master data in the database.
     * Logs the operation and handles the database interaction with error management.
     *
     * @param payload - The master data to be upserted.
     * @param userId - ID of the user performing the operation.
     * @returns A promise that resolves with no value, indicating completion of the upsert operation.
     * @throws Error when the database operation fails or encounters an unknown error.
     */
    public static async upsertMasterData(payload: MasterDataPayload, userId: string): Promise<void> {
        logger.info(`Master Data table updated by ${userId}`);
        try {
            const db = await cds.connect.to("db");
            const data = Array.isArray(payload.data) ? payload.data : [payload.data];
            const { MasterData } = db.entities("opal.esourcing");
            await cds.run(UPSERT.into(MasterData).entries(data));
        } catch (error: unknown) {
            if (error instanceof Error) {
                logger.error(`Error in upserting master data: ${error.message}`);
                throw new Error(`Failed to update master data: ${error.message}`);
            } else {
                logger.error("An unknown error occurred");
                throw new Error("An unknown error occurred");
            }
        }
    }
}
