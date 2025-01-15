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
