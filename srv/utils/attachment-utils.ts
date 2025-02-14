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
}
