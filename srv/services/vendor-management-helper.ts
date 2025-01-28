import AttachmentUtils from "../utils/attachment-utils";
import { SERVERMESSAGES } from "../literals/constants";
import logger from "cf-nodejs-logging-support";
import cds, { Request } from "@sap/cds";
import { autoInjectable, container } from "tsyringe";
import { I18n } from "../i18n/i18n";
import { DMSService } from "../integrations/dms-service";
import { VendorOverview } from "#cds-models/VendorManagementService";
import { CertificateStatusPriorities } from "../literals/enums";
@autoInjectable()
export class VendorManagementHelper {
    dmsService: DMSService = container.resolve(DMSService);
    public async addVendorOverviewStatuses(results: VendorOverview) {
        //  // Check if results is an array (multiple vendors) or a single object (one vendor)
        //  if (Array.isArray(results)) {
        //     // Handle multiple vendors
        //     return Promise.all(results.map(async vendor => {
        //         return await this.appendLowestStatus(vendor);
        //     }));
        // } else if (results) {
        //     // Handle single vendor
        //     return await this.appendLowestStatus(results);
        // }
        return results;
    }
    public async checkFileBeforeUpload(req: Request) {
        try {
            if (await AttachmentUtils.isFileTypeIllegal(req.data)) {
                logger.info(SERVERMESSAGES.ILLEGAL_ATTACHMENT);
                return req.error(403, SERVERMESSAGES.ILLEGAL_ATTACHMENT);
            }
        } catch (error: unknown) {
            // Assume error is an object with potential code and message properties
            const errorCode =
                typeof error === "object" && error !== null && "code" in error && typeof (error as { code: unknown }).code === "number"
                    ? (error as { code: number }).code
                    : 500;

            const errorMessage =
                typeof error === "object" && error !== null && "message" in error && typeof (error as { message: unknown }).message === "string"
                    ? (error as { message: string }).message
                    : SERVERMESSAGES.UNEXPECTED_ERROR;

            logger.info(`Error Code: ${errorCode}, Error Message: ${errorMessage}`, error);
            return req.error(500, SERVERMESSAGES.UNEXPECTED_ERROR);
        }
    }
    public async readAttachment(req: Request) {
        const { data } = req;
        const db = await cds.connect.to("db");
        const { Attachments } = db.entities;
        const attachmentID = data.ID;
        const attachmentData = await SELECT.one.from(Attachments).where({ id: attachmentID });
        if (!attachmentData) {
            const message = await I18n.getTextfromi18n("NO_ATTACHMENT_FOUND", [attachmentID]);
            return req.reject(404, message);
        }
        if (!attachmentData.dmsID) return req.reject(404, SERVERMESSAGES.DMS_NO_FILE);
        const fileContent = await this.dmsService.getFileById(attachmentData.dmsID);
        if (!fileContent) return req.reject(404, SERVERMESSAGES.DMS_NO_FILE);

        // req.res.setHeader("Content-Type", fileContent.mediaType);
        // req.res.setHeader("Content-Disposition", "inline;filename=" + contentDisposition(`"${fileContent.fileName}"`));
        // return {
        //     value: Readable.from(fileContent.content),
        //   }
        const headers = {
            "Content-Type": fileContent.mediaType,
            "Content-Disposition": `inline; filename="${fileContent.fileName}"`
        };
        req.reply({
            headers: headers,
            body: fileContent.content
        });
    }
    public async createAttachment(req: Request) {
        try {
            const db = await cds.connect.to("db");
            const { Attachments } = db.entities;
            const attachmentID = req.data.ID;
            const attachmentData = await SELECT.one.from(Attachments).where({ id: attachmentID });
            if (!attachmentData) {
                const message = await I18n.getTextfromi18n("NO_ATTACHMENT_FOUND", [attachmentID]);
                return req.reject(404, message);
            }
            const fileBuffer = await AttachmentUtils.getFileBufferFromHTTPReq(req.data.content);
            const dmsFileID = await this.dmsService.createAttachment(attachmentData.fileName, attachmentData.mimeType, fileBuffer);
            if (!dmsFileID) return req.reject(404, SERVERMESSAGES.DMS_UPLOAD_FAIL);
            attachmentData.dmsID = dmsFileID;
            // Update with dms id
            return await UPDATE(Attachments, { ID: attachmentData.ID }).with(attachmentData);
        } catch (error: unknown) {
            // Assume error is an object with potential code and message properties
            const errorCode =
                typeof error === "object" && error !== null && "code" in error && typeof (error as { code: unknown }).code === "number"
                    ? (error as { code: number }).code
                    : 500;

            const errorMessage =
                typeof error === "object" && error !== null && "message" in error && typeof (error as { message: unknown }).message === "string"
                    ? (error as { message: string }).message
                    : SERVERMESSAGES.UNEXPECTED_ERROR;

            logger.info(`Error Code: ${errorCode}, Error Message: ${errorMessage}`, error);
            return req.error(500, SERVERMESSAGES.UNEXPECTED_ERROR);
        }
    }
    public async updateStatusesAndSendNotification() {
        //Update Certificate Statuses
    }

    /** PRIVATE METHODS */

    private getStatusPriority(status: string | undefined | null): number {
        return CertificateStatusPriorities[status as keyof typeof CertificateStatusPriorities] ?? CertificateStatusPriorities.NoCertificates;
    }
}
