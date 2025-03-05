import logger from "cf-nodejs-logging-support";
import fs from "fs";
import { GeneralHTTPException } from "../exceptions/custom-exceptions";
import { QUESTIONNAIREDOCTYPES } from "../literals/constants";
import { DocumentDetails, MyError } from "../types/common-types";

export abstract class DocumentService {
    /**
     * Retrieves a questionnaire document by its name.
     *
     * @param documentType - Type of the document to retrieve.
     * @returns An object containing the file name, MIME type, and content of the document.
     * @throws {GeneralHTTPException} If there is an error reading the document.
     */
    public static async getQuestionnaireDocumentByName(documentType: string) {
        const filePath = "srv/resources/questionnaire/"; //default path, overwrite in switch if needed
        let fileName = "";
        let mimeType = ""; //default type, overwrite in switch if needed
        switch (documentType) {
            case QUESTIONNAIREDOCTYPES.OPAL_SUPPLIER_CODE_OF_CONDUCT:
                fileName = "Opal Supplier Code of Conduct.pdf";
                mimeType = "application/pdf";
                break;
            case QUESTIONNAIREDOCTYPES.HSSE_PERFORMANCE:
                fileName = "HSSE Performance v2.xlsx";
                mimeType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
                break;
            case QUESTIONNAIREDOCTYPES.MGMT_DISPOSAL_WASTE:
                fileName = "Management & Disposal of Waste v13.1.docx";
                mimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
                break;
            default:
                throw new GeneralHTTPException("Invalid document type", 400);
        }
        try {
            const data = fs.readFileSync(filePath + fileName);
            return { fileName: fileName, mimeType: mimeType, content: data } as DocumentDetails;
        } catch (error) {
            const err = error as MyError;
            logger.error(`Error reading document: ${err.message}`);
            throw new GeneralHTTPException("Error reading document", 500);
        }
    }
}
