import { DESTINATIONS } from "../literals/constants";
import { DestinationService } from "./destination-service";
import { executeHttpRequest, HttpRequestConfig } from "@sap-cloud-sdk/http-client";
import { DMSFileContent } from "../types/common-types";
import logger from "cf-nodejs-logging-support";
import FormData from "form-data";
import { Buffer } from "buffer";
import { autoInjectable, container } from "tsyringe";

@autoInjectable()
export class DMSService {
    static readonly destService: DestinationService = container.resolve(DestinationService);
    /**
     * Retrieves a portal file by its ID.
     * @param fileId The unique identifier for the file.
     * @returns A promise that resolves to the file data as an array buffer, or undefined if an error occurs.
     */
    public async getFileById(fileId: string): Promise<DMSFileContent | undefined> {
        try {
            const destinationDetails = await DMSService.destService.getDMSDestination();
            const destProps = destinationDetails.destinationConfiguration;
            const options: HttpRequestConfig = {
                url: `/browser/${destProps.DMSCAPRepositoryID}/root?objectId=${fileId}&cmisselector=content&download=attachment`,
                method: "GET",
                responseType: "arraybuffer"
            };
            const response = await executeHttpRequest(
                {
                    destinationName: DESTINATIONS.DMS,
                    useCache: true
                },
                options,
                {
                    fetchCsrfToken: false
                }
            );
            const { data } = response;
            return {
                fileName: data.fileName,
                mediaType: data.mediaType,
                content: data
            };
        } catch (error) {
            logger.error(error);
            return undefined;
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
            const destProps = destinationDetails.destinationConfiguration;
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

            const oResponse = await executeHttpRequest({ destinationName: DESTINATIONS.DMS, useCache: true }, options, { fetchCsrfToken: false });
            return JSON.parse(oResponse.data).properties["cmis:objectId"].value;
        } catch (oError) {
            logger.error(oError);
            return null;
        }
    }

    // /**
    //  * Get data of a file with its file path
    //  * @param filePath Path of the file
    //  * @returns Promise with file content
    //  */
    // static async getFileWithFilePath(filePath: string): Promise<DmsAttachment|null> {
    //     try {
    //         filePath = filePath.startsWith('/') ? filePath : "/" + filePath;
    //         const destinationDetails = await DMSService.destService.getDMSDestination();
    //         const destProps = destinationDetails.destinationConfiguration;
    //         const token = destinationDetails.authTokens[0].value;
    //         const dmsBrowseURL = destProps.URL + destProps.APIBrowsePath;
    //         const session = new cmis.CmisSession(dmsBrowseURL);
    //         session.setToken(token);
    //         await session.loadRepositories();
    //         const docInfo = await session.getObjectByPath(filePath.trim());
    //         const options : HttpRequestConfig = {
    //             url: `/browser/${destProps.DMSCAPRepositoryID}/root?objectId=${docInfo.succinctProperties["cmis:objectId"]}&cmisselector=content&download=attachment`,
    //             method: "GET",
    //             responseType: "arraybuffer",
    //         };
    //         const response = await executeHttpRequest(
    //             {
    //                 destinationName: DESTINATIONS.DMS,
    //                 useCache: true,
    //             },
    //             options,
    //             {
    //                 fetchCsrfToken: false,
    //             }
    //         );
    //         return {
    //             ID: docInfo.succinctProperties["cmis:objectId"],
    //             fileName: docInfo.succinctProperties["cmis:contentStreamFileName"],
    //             mimeType: docInfo.succinctProperties["cmis:contentStreamMimeType"],
    //             content: response.data,
    //         };
    //     } catch (error) {
    //         logger.error(error);
    //         return null;
    //     }
    // }
}
