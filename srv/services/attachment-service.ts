import cds, { Request } from "@sap/cds";
import logger from "cf-nodejs-logging-support";
import { NextFunction } from "express";
import { Readable } from "stream";
import { autoInjectable, container } from "tsyringe";
import { GenericErrorHandler } from "../exceptions/generic-error-handler";
import { DMSService } from "../integrations/dms-service";
import { SERVERMESSAGES } from "../literals/constants";
import AttachmentUtils from "../utils/attachment-utils";
@autoInjectable()
export class AttachmentService {
    dmsService: DMSService = container.resolve(DMSService);

    /**
     * Handles the creation of an attachment in the DMS.
     *
     * @param req - The request object containing the attachment data.
     * @returns A promise that resolves when the attachment is created.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async handleAttachmentCreateInDMS(req: any) {
        try {
            if (req?.req?.files?.length !== 1) {
                return req.reject(400, SERVERMESSAGES.ERROR_ONE_FILE_EXPECTED);
            }
            req.data.fileName = req?.req?.files?.[0]?.originalname;
            req.data.mediaType = req?.req?.files?.[0]?.mimetype;
            if (await AttachmentUtils.isFileTypeIllegal(req.data)) {
                logger.info(SERVERMESSAGES.ILLEGAL_ATTACHMENT);
                return req.error(403, SERVERMESSAGES.ILLEGAL_ATTACHMENT);
            }
            const db = await cds.connect.to("db");
            const { Attachments } = db.entities("opal.esourcing");
            const attachmentID = req.data.ID;
            const attachmentData = await SELECT.one.from(Attachments).where({ ID: attachmentID });
            if (!attachmentData) {
                return req.reject(404, `${SERVERMESSAGES.NO_ATTACHMENT_FOUND} ${attachmentID}`);
            }
            if (attachmentData.dmsID) return req.reject(400, SERVERMESSAGES.ATTACHMENT_ALREADY_EXIST);
            const fileBuffer = req?.req?.files?.[0].buffer;
            const sDMSFileID = await this.dmsService.createAttachment(attachmentData.fileName, attachmentData.mediaType, fileBuffer);
            if (!sDMSFileID) return req.reject(404, SERVERMESSAGES.DMS_UPLOAD_FAIL);
            attachmentData.dmsID = sDMSFileID;
            await db.run(UPDATE.entity(Attachments).byKey(attachmentID).with(attachmentData));
        } catch (error) {
            logger.error(SERVERMESSAGES.ERROR_CREATING_ATTACHMENT, error);
            GenericErrorHandler.handleError(error);
        }
    }

    /**
     * Handles the deletion of an attachment from the DMS.
     *
     * @param req - The request object containing the attachment ID.
     * @returns A promise that resolves when the attachment is deleted.
     */
    public async handleAttachmentDelete(req: Request) {
        try {
            const db = await cds.connect.to("db");
            const { Attachments } = db.entities("opal.esourcing");
            const attachmentID = req.data.ID;
            const attachmentData = await SELECT.one.from(Attachments).where({ ID: attachmentID });
            if (!attachmentData) {
                return req.reject(404, `${SERVERMESSAGES.NO_ATTACHMENT_FOUND} ${attachmentID}`);
            }
            if (!attachmentData.dmsID) return req.reject(404, SERVERMESSAGES.DMS_NO_FILE);
            await this.dmsService.deleteDocument(attachmentData.dmsID);
            await db.run(DELETE.from(Attachments).byKey(attachmentID));
        } catch (error) {
            logger.error(SERVERMESSAGES.DMS_DELETE_FAIL, error);
            GenericErrorHandler.handleError(error);
        }
    }

    /**
     * Handles the reading of an attachment from the DMS.
     *
     * @param req - The request object containing the attachment ID.
     * @param next - The next function to call in the request chain.
     * @returns A promise that resolves when the attachment is read.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async handleAttachmentRead(req: any, next: NextFunction) {
        try {
            const sUrl = req?._?.req?.path ?? "";
            if (!sUrl || (sUrl.includes("/Attachments") && !sUrl.includes("content"))) {
                return next();
            }
            const db = await cds.connect.to("db");
            const { Attachments } = db.entities("opal.esourcing");
            const attachmentID = req.data.ID;
            const attachmentData = await SELECT.one.from(Attachments).where({ ID: attachmentID });
            if (!attachmentData) {
                return req.reject(404, `${SERVERMESSAGES.NO_ATTACHMENT_FOUND} ${attachmentID}`);
            }
            if (!attachmentData.dmsID) return req.reject(404, SERVERMESSAGES.DMS_NO_FILE);

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const oFile = await this.dmsService.getFileById(attachmentData.dmsID);
            req._.res.setHeader("Content-Type", attachmentData.mediaType);
            req._.res.setHeader("Content-Disposition", "attachment; filename=" + attachmentData.fileName);
            return {
                value: Readable.from(oFile)
            };
        } catch (error) {
            logger.error(SERVERMESSAGES.ERROR_READING_ATTACHMENT, error);
            GenericErrorHandler.handleError(error);
        }
    }
}
