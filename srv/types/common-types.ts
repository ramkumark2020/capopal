import { Readable } from "stream";

export type DestinationType = {
    owner: {
        SubaccountId: string;
        InstanceId: string | null;
    };
    destinationConfiguration: destinationConfigurationType;
    authTokens: AuthTokensType;
};

export type destinationConfigurationType = {
    Name: string;
    Type: string;
    URL: string;
    Authentication: string;
    ProxyType: string;
    User: string;
    Password: string;
    PrivateKey: string;
    PublicKey: string;
    APIBrowsePath: string;
    DMSCAPRepositoryID: string;
};

export type DmsAttachment = {
    ID: string;
    fileName: string;
    mimeType: string;
    content: string;
};

export type DMSFileContent = {
    fileName: string;
    mediaType: string;
    content: Readable;
};

export type AuthTokensType = {
    type: string;
    value: string;
    http_header: {
        key: string;
        value: string;
    };
}[];

export type MSGraphAttachment = {
    name: string;
    contentType: string;
    buffer: Buffer;
};

export type Payload = {
    /**
     * Data to be upserted. Can be a single record or an array of records.
     */
    data: Record<string, unknown> | Array<Record<string, unknown>>;
};
