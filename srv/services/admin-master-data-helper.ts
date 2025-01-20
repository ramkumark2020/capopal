import * as cds from "@sap/cds";
import logger from "cf-nodejs-logging-support";
interface MasterDataPayload {
    data: Record<string, unknown> | Array<Record<string, unknown>>;
}
export abstract class ManageMasterDataHelper {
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
