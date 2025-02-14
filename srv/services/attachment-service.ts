import cds, { Request } from "@sap/cds";
import logger from "cf-nodejs-logging-support";
import { Readable } from "stream";
import { autoInjectable, container } from "tsyringe";
import { GenericErrorHandler } from "../exceptions/generic-error-handler";
import { DMSService } from "../integrations/dms-service";
import { SERVERMESSAGES } from "../literals/constants";
import AttachmentUtils from "../utils/attachment-utils";
@autoInjectable()
export class AttachmentService {
    dmsService: DMSService = container.resolve(DMSService);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async handleAttachmentCreateInDMS(req: any) {
        try {
            if (req?.req?.files?.length !== 1) {
                return req.reject(400, "Exactly one file must be uploaded using form data");
            }
            req.data.fileName = req?.req?.files?.[0]?.originalname;
            req.data.mediaType = req?.req?.files?.[0]?.mimetype;
            if (await AttachmentUtils.isFileTypeIllegal(req.data)) {
                logger.info(SERVERMESSAGES.ILLEGAL_ATTACHMENT);
                return req.error(403, SERVERMESSAGES.ILLEGAL_ATTACHMENT);
            }
            const db = await cds.connect.to("db");
            const { Attachments } = db.entities("opal.esourcing");
            const sAttachmentID = req.data.ID;
            const oAttachment = await db.run(SELECT.from(Attachments).byKey(sAttachmentID));
            if (!oAttachment) return req.reject(404, `No attachment found for ID ${sAttachmentID}`);
            if (oAttachment.dmsID)
                return req.reject(400, "Attachment already exists in DMS. Please delete the existing attachment before uploading a new one");
            const oFileBuffer = req?.req?.files?.[0].buffer;
            const sDMSFileID = await this.dmsService.createAttachment(oAttachment.fileName, oAttachment.mediaType, oFileBuffer);
            if (!sDMSFileID) return req.reject(404, "Failed to upload file in DMS");
            oAttachment.dmsID = sDMSFileID;
            await db.run(UPDATE.entity(Attachments).byKey(sAttachmentID).with(oAttachment));
        } catch (error) {
            logger.error(`Error creating attachment in DMS`, error);
            GenericErrorHandler.handleError(error);
        }
    }

    public async handleAttachmentDelete(req: Request) {
        try {
            const db = await cds.connect.to("db");
            const { Attachments } = db.entities("opal.esourcing");
            const sAttachmentID = req.data.ID;
            const oAttachment = await db.run(SELECT.from(Attachments).byKey(sAttachmentID));
            if (!oAttachment) {
                return req.reject(404, `No attachment found for ID ${sAttachmentID}`);
            }
            if (!oAttachment.dmsID) return req.reject(404, "Attachment content reference in DMS not found");
            await this.dmsService.deleteDocument(oAttachment.dmsID);
            await db.run(DELETE.from(Attachments).byKey(sAttachmentID));
        } catch (error) {
            logger.error(`Error deleting attachment from DMS`, error);
            GenericErrorHandler.handleError(error);
        }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async handleAttachmentRead(req: any, next: any) {
        try {
            const sUrl = req?._?.req?.path ?? "";
            if (!sUrl.includes("/Attachments") && !sUrl.includes("content")) {
                return next();
            }
            const db = await cds.connect.to("db");
            const { Attachments } = db.entities("opal.esourcing");
            const sAttachmentID = req.data.ID;
            const oAttachment = await db.run(SELECT.from(Attachments).byKey(sAttachmentID));
            if (!oAttachment) {
                return req.reject(404, `No attachment found for ID ${sAttachmentID}`);
            }
            if (!oAttachment.dmsID) return req.reject(404, "Attachment content reference in DMS not found");
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const oFile = await this.dmsService.getFileById(oAttachment.dmsID);
            req._.res.setHeader("Content-Type", oAttachment.mediaType);
            req._.res.setHeader("Content-Disposition", "attachment; filename=" + oAttachment.fileName);
            return {
                value: Readable.from(oFile)
            };
        } catch (error) {
            logger.error(`Error reading attachment from DMS`, error);
            GenericErrorHandler.handleError(error);
        }
    }
}
