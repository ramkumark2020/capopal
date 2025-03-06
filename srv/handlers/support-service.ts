import cds from "@sap/cds";
import logger from "cf-nodejs-logging-support";
import { Readable } from "stream";
import { GenericErrorHandler } from "../exceptions/generic-error-handler";
import { I18n } from "../i18n/i18n";
import { DocumentService } from "../services/document-service";

export class SupportService extends cds.ApplicationService {
    init() {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        this.on("READ", "QuestionnaireReferenceDocuments", async (req: any) => {
            try {
                const sUrl = req?._?.req?.path ?? "";
                if (!sUrl.includes("content")) {
                    return req.reject(403, await I18n.getTextfromi18n("ERR_UNAUTH_OPERATION"));
                }
                const fileData = await DocumentService.getQuestionnaireDocumentByName(req.data.documentType);
                return {
                    value: Readable.from(fileData.content),
                    $mediaContentType: fileData.mimeType,
                    $mediaContentDispositionFilename: fileData.fileName,
                    $mediaContentDispositionType: "attachment"
                };
            } catch (error) {
                const err = error as Error;
                logger.error(`Error reading document: ${err.message}`);
                await GenericErrorHandler.handleError("Error in reading questionnaire reference document", req);
            }
        });
        return super.init();
    }
}
