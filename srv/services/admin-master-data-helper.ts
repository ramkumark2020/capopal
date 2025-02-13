import cds, { Request } from "@sap/cds";
import logger from "cf-nodejs-logging-support";
import { MyError, QuestionnaireMasterDataTemplate } from "../types/common-types";
import { PassThrough } from "stream";
import { read as readXlsx, utils as xlsx_utils, WorkBook } from "xlsx";
import { QuestionnaireTemplate } from "#cds-models/ManageMasterDataService";
import { randomUUID } from "crypto";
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

    public static async updateQuestionnaireMasterData(req: Request): Promise<void> {
        const { data } = req;
        return new Promise((resolve, reject) => {
            const stream: PassThrough = new PassThrough();
            const chunks: Buffer[] = [];

            stream.on("data", (chunk) => {
                chunks.push(chunk);
            });
            stream.on("end", () => {
                const template: QuestionnaireMasterDataTemplate = this.convertQuestionnaireTemplateFromXLSX(Buffer.concat(chunks).toString("base64"));
                this._updateQuestionnaireTemplate(template).then(resolve).catch(reject);
            });
            stream.on("error", (err) => {
                logger.error(err.message);
                reject(new Error("Error reading Excel file"));
            });
            data.content.pipe(stream);
        });
    }

    private static convertQuestionnaireTemplateFromXLSX(buff: string): QuestionnaireMasterDataTemplate {
        try {
            const file: WorkBook = readXlsx(buff, { type: "base64" });

            const questionnaireTemplate: QuestionnaireMasterDataTemplate = {
                template: xlsx_utils.sheet_to_json(file.Sheets["QuestionnaireTemplates"]),
                departments: xlsx_utils.sheet_to_json(file.Sheets["QuestionnaireDepartments"]),
                sections: xlsx_utils.sheet_to_json(file.Sheets["QuestionnaireSections"]),
                questions: xlsx_utils.sheet_to_json(file.Sheets["QuestionnaireQuestions"]),
                valueHelps: xlsx_utils.sheet_to_json(file.Sheets["QuestionnaireFieldVH"])
            };
            return questionnaireTemplate;
        } catch (error) {
            const err = error as MyError;
            logger.error(err.message);
            throw new Error("Error reading Excel file");
        }
    }

    private static async _updateQuestionnaireTemplate(template: QuestionnaireMasterDataTemplate): Promise<void> {
        const db = await cds.connect.to("db");
        const { QuestionnaireTemplates, QuestionnaireDepartments, QuestionnaireSections, QuestionnaireQuestions, QuestionnaireFieldVH } =
            db.entities("opal.esourcing");
        if (template.template.length > 0) {
            //Check if the same template name and version already exists
            const existingTemplates: QuestionnaireTemplate = await db.run(
                SELECT.one(QuestionnaireTemplates).where({
                    templateName: template.template[0]?.templateName,
                    version: template.template[0]?.version?.toString()
                })
            );
            const templateId = existingTemplates ? existingTemplates.ID : randomUUID();

            //Update all the entires with the template ID
            template.template.forEach((entry) => {
                entry.ID = templateId;
            });
            template.departments.forEach((entry) => {
                entry.template_ID = templateId;
            });
            template.sections.forEach((entry) => {
                entry.template_ID = templateId;
            });
            template.questions.forEach((entry) => {
                entry.template_ID = templateId;
            });

            try {
                await Promise.all([
                    db.run(UPSERT.into(QuestionnaireTemplates).entries(template.template)),
                    db.run(UPSERT.into(QuestionnaireDepartments).entries(template.departments)),
                    db.run(UPSERT.into(QuestionnaireSections).entries(template.sections)),
                    db.run(UPSERT.into(QuestionnaireQuestions).entries(template.questions)),
                    db.run(UPSERT.into(QuestionnaireFieldVH).entries(template.valueHelps))
                ]);
            } catch (error) {
                const err = error as MyError;
                logger.error(err.message);
                throw new Error("Error updating templates in the database");
            }
        }
    }
}
