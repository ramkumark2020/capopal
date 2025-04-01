import cds, { Request } from "@sap/cds";
import logger from "cf-nodejs-logging-support";
import { MyError, QuestionnaireMasterDataTemplate, MasterDataUpload } from "../types/common-types";
import { PassThrough } from "stream";
import { read as readXlsx, utils as xlsx_utils, WorkBook } from "xlsx";
import { QuestionnaireTemplate } from "#cds-models/ManageMasterDataService";
import { randomUUID } from "crypto";
import { I18n } from "../i18n/i18n";
import { GeneralHTTPException } from "../exceptions/custom-exceptions";

/**
 * Abstract class containing static method to upsert master data.
 * Provides a utility function to handle insertion or update of master data entries.
 */
export abstract class ManageMasterDataHelper {
    /**
     * Upserts master data in the database.
     * Logs the operation and handles the database interaction with error management.
     *
     * @param req - The incoming request object containing the Excel file.
     * @param userId - ID of the user performing the operation.
     * @returns A promise that resolves with no value, indicating completion of the upsert operation.
     * @throws Error when the database operation fails or encounters an unknown error.
     */
    public static async upsertMasterData(req: Request): Promise<void> {
        logger.info(`Master Data table updated by ${req.user.id}`);
        const { data } = req;
        return new Promise((resolve, reject) => {
            const stream: PassThrough = new PassThrough();
            const chunks: Buffer[] = [];

            stream.on("data", (chunk) => {
                chunks.push(chunk);
            });
            stream.on("end", () => {
                const data: MasterDataUpload = this.convertMasterDataUploadFromXLSX(Buffer.concat(chunks).toString("base64"));
                this._updateMasterData(data).then(resolve).catch(reject);
            });
            stream.on("error", (err) => {
                logger.error(err.message);
                reject(new Error("Error reading Excel file"));
            });
            data.content.pipe(stream);
        });
    }
    /**
     * Updates the questionnaire master data in the database.
     * Reads the incoming Excel file, converts it to JSON, and updates the database.
     *
     * @param req - The incoming request object containing the Excel file.
     * @returns A promise that resolves with no value, indicating completion of the update operation.
     * @throws Error when the Excel file cannot be read or the database operation fails.
     */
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
    /**
     * Updates the master data in the database.
     * Reads the incoming Excel file, converts it to JSON, and updates the database.
     *
     * @param req - The incoming request object containing the Excel file.
     * @returns A promise that resolves with no value, indicating completion of the update operation.
     * @throws Error when the Excel file cannot be read or the database operation fails.
     */
    private static convertMasterDataUploadFromXLSX(buff: string): MasterDataUpload {
        try {
            const file: WorkBook = readXlsx(buff, { type: "base64" });

            const masterDataUpload: MasterDataUpload = {
                masterData: xlsx_utils.sheet_to_json(file.Sheets["MasterData"])
            };
            return masterDataUpload;
        } catch (error) {
            const err = error as MyError;
            logger.error(err.message);
            throw new Error("Error reading Excel file");
        }
    }
    /**
     * Converts the incoming Excel file to JSON format.
     * Reads the file content, extracts the data, and converts it to a JSON object.
     *
     * @param buff - The Excel file content in base64 format.
     * @returns A JSON object containing the questionnaire template data.
     * @throws Error when the Excel file cannot be read.
     */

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

    /**
     * Updates the questionnaire template in the database.
     * Upserts the questionnaire template, departments, sections, questions, and value helps.
     *
     * @param template - The questionnaire template data to be updated.
     * @returns A promise that resolves with no value, indicating completion of the update operation.
     * @throws Error when the database operation fails.
     */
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
            //If it exists, dont create a new one, throw an error
            if (existingTemplates) {
                logger.error("Template with the same name and version already exists");
                throw new GeneralHTTPException(await I18n.getTextfromi18n("TEMPLATE_ALREADY_EXIST"), 400);
            }
            //Check if the template name is already exists
            const existingTemplateName: QuestionnaireTemplate = await db.run(
                SELECT.one(QuestionnaireTemplates).where({
                    templateName: template.template[0]?.templateName
                })
            );
            //If it exists, update the old template isActive to false
            if (existingTemplateName) {
                await db.run(UPDATE(QuestionnaireTemplates).set({ isActive: false }).where({ templateName: template.template[0]?.templateName }));
            }
            const templateId = randomUUID();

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
            template.valueHelps.forEach((entry) => {
                entry.template_ID = templateId;
            });
            try {
                await Promise.all([
                    db.run(INSERT.into(QuestionnaireTemplates).entries(template.template)),
                    db.run(INSERT.into(QuestionnaireDepartments).entries(template.departments)),
                    db.run(INSERT.into(QuestionnaireSections).entries(template.sections)),
                    db.run(INSERT.into(QuestionnaireQuestions).entries(template.questions)),
                    db.run(INSERT.into(QuestionnaireFieldVH).entries(template.valueHelps))
                ]);
            } catch (error) {
                const err = error as MyError;
                logger.error(err.message);
                throw new Error("Error updating templates in the database");
            }
        }
    }

    /**
     * Updates the master data in the database.
     * Upserts the master data entries.
     *
     * @param data - The master data to be updated.
     * @returns A promise that resolves with no value, indicating completion of the update operation.
     * @throws Error when the database operation fails.
     */
    private static async _updateMasterData(data: MasterDataUpload): Promise<void> {
        const db = await cds.connect.to("db");
        const { MasterData } = db.entities("opal.esourcing");
        if (data.masterData.length > 0) {
            try {
                //delete all the existing entries and insert the new ones
                await DELETE.from(MasterData);
                await Promise.all([db.run(INSERT.into(MasterData).entries(data.masterData))]);
            } catch (error) {
                const err = error as MyError;
                logger.error(err.message);
                throw new Error("Error updating templates in the database");
            }
        }
    }
}
