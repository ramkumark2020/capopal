import { executeHttpRequest, HttpRequestConfig } from "@sap-cloud-sdk/http-client";
import { Buffer } from "buffer";
import logger from "cf-nodejs-logging-support";
import FormData from "form-data";
import { autoInjectable, container } from "tsyringe";
import { DESTINATIONS } from "../literals/constants";
import { DestinationService } from "./destination-service";

@autoInjectable()
export class DMSService {
    static readonly destService: DestinationService = container.resolve(DestinationService);
    /**
     * Retrieves a portal file by its ID.
     * @param fileId The unique identifier for the file.
     * @returns A promise that resolves to the file data as an array buffer, or undefined if an error occurs.
     */
    public async getFileById(fileId: string): Promise<Buffer> {
        try {
            const destinationDetails = await DMSService.destService.getDMSDestination();
            const destProps = destinationDetails?.destinationConfiguration;
            const options: HttpRequestConfig = {
                url: `/browser/${destProps.DMSCAPRepositoryID}/root?objectId=${fileId}&cmisselector=content&download=attachment`,
                method: "GET",
                responseType: "arraybuffer"
            };
            const response = await executeHttpRequest({ destinationName: DESTINATIONS.DMS, useCache: true }, options, { fetchCsrfToken: false });
            return response.data;
        } catch (error) {
            logger.error(`Error reading file from DMS ${fileId}`, error);
            throw error;
        }
    }

    /**
     * Creates a portal attachment using the given file data.
     * @param fileName The original file name.
     * @param mimeType The MIME type of the file.
     * @param fileBuffer The buffer containing file data.
     * @returns The Object ID of the created document, or null if an error occurs.
     */
    public async createAttachment(fileName: string, mimeType: string, fileBuffer: Buffer): Promise<string | null> {
        try {
            const destinationDetails = await DMSService.destService.getDMSDestination();
            const destProps = destinationDetails?.destinationConfiguration;
            fileName = `${new Date().getTime()}_${fileName}`; // Ensures the file name is unique
            const form = new FormData();
            form.append("cmisaction", "createDocument");
            form.append("propertyId[0]", "cmis:name");
            form.append("propertyValue[0]", fileName);
            form.append("propertyId[1]", "cmis:objectTypeId");
            form.append("propertyValue[1]", "cmis:document");
            form.append("file", fileBuffer, { filename: fileName, contentType: mimeType });
            const payload = form.getBuffer();
            const headers = form.getHeaders();
            const options: HttpRequestConfig = {
                method: "POST",
                url: `/browser/${destProps.DMSCAPRepositoryID}/root`,
                maxContentLength: Infinity,
                maxBodyLength: Infinity,
                headers: headers,
                data: payload,
                responseType: "application/json"
            };
            const response = await executeHttpRequest({ destinationName: DESTINATIONS.DMS, useCache: true }, options, { fetchCsrfToken: false });
            return JSON.parse(response.data).properties["cmis:objectId"].value;
        } catch (error) {
            logger.error("Error creating document in DMS", error);
            throw error;
        }
    }

    /**
     * Deletes a portal attachment by its ID.
     * @param {String} documentId The unique identifier for the document.
     * @returns The status code of the deletion operation.
     */
    public async deleteDocument(documentId: string) {
        const destinationDetails = await DMSService.destService.getDMSDestination();
        const destProps = destinationDetails?.destinationConfiguration;
        try {
            const form = new FormData();
            form.append("cmisaction", "delete");
            form.append("allVersions", "true");
            form.append("objectId", documentId);
            const aHeaders = form.getHeaders();
            const options: HttpRequestConfig = {
                method: "POST",
                url: `/browser/${destProps.DMSCAPRepositoryID}/root`,
                headers: aHeaders,
                data: form,
                responseType: "application/json"
            };
            await executeHttpRequest({ destinationName: DESTINATIONS.DMS, useCache: true }, options, { fetchCsrfToken: false });
        } catch (error) {
            logger.error(`Error deleting DMS document ${documentId}`, error);
            throw error;
        }
    }
}
