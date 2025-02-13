import { PassThrough, Readable } from "stream";
import { AllowedExtensions, AllowedMimeTypes } from "../literals/enums";

export default class AttachmentUtils {
    /**
     * Asynchronously check if a file's type is illegal based on MIME type and extensions.
     * @param {Attachment} Payload - An object containing file information, including `fileName` and `mediaType`.
     * @returns {boolean} Returns `true` if the file type is legal; otherwise, `false`.
     */
    static isFileTypeIllegal(Payload: { fileName?: string | null; mediaType?: string | null }): boolean {
        return !(this.isMimeTypeAllowed(Payload.mediaType) && this.isExtensionAllowed(Payload.fileName));
    }

    /**
     * Check if the provided MIME type is among the allowed MIME types.
     * @param {string | undefined | null} mediaType - The MIME type to check.
     * @returns {boolean} Returns `true` if the MIME type is allowed; otherwise, `false`.
     */
    static isMimeTypeAllowed(mediaType: string | undefined | null): boolean {
        if (!mediaType) return false;
        const allowedMimeTypes = Object.values(AllowedMimeTypes) as string[];
        return allowedMimeTypes.includes(mediaType);
    }

    /**
     * Check if the file extension of the provided filename is among the allowed extensions.
     * @param {string | undefined | null} filename - The filename to check.
     * @returns {boolean} Returns `true` if the file extension is allowed; otherwise, `false`.
     */
    static isExtensionAllowed(filename: string | undefined | null): boolean {
        if (!filename) return false;
        const extension = filename.split(".").pop()?.toLowerCase();
        const allowedExtensions = Object.values(AllowedExtensions) as string[];
        return allowedExtensions.includes(extension as string);
    }

    /**
     * @deprecated Remove this method in the future.
     * Asynchronously gets a file buffer from an HTTP request's data stream.
     * @param data A readable stream containing the file data from the HTTP request.
     * @returns A promise that resolves with the file's buffer.
     */
    static getFileBufferFromHTTPReq(data: Readable): Promise<Buffer> {
        return new Promise((resolve, reject) => {
            const stream = new PassThrough();
            const chunks: Buffer[] = [];
            stream.on("data", function (chunk: Buffer) {
                chunks.push(chunk);
            });
            stream.on("end", function () {
                resolve(Buffer.concat(chunks));
            });
            stream.on("error", function (error) {
                reject(error);
            });
            data.pipe(stream);
        });
    }
}
