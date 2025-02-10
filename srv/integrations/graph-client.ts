import { ClientSecretCredential } from "@azure/identity";
import { Client } from "@microsoft/microsoft-graph-client";
import { TokenCredentialAuthenticationProvider } from "@microsoft/microsoft-graph-client/authProviders/azureTokenCredentials";

import "isomorphic-fetch";

const scopes = ["https://graph.microsoft.com/.default"];

export function makeClient(params: { tenantId: string; clientId: string; clientSecret: string; debugLogging?: boolean }) {
    const { tenantId, clientId, clientSecret, debugLogging = false } = params;

    const credential = new ClientSecretCredential(tenantId, clientId, clientSecret);

    const authProvider = new TokenCredentialAuthenticationProvider(credential, {
        scopes
    });

    return Client.initWithMiddleware({
        debugLogging,
        authProvider
    });
}
