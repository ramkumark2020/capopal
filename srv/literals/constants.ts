export abstract class DESTINATIONS {
    static readonly DEST = "DestinationService";
    static readonly IAS = "IASSCIMService";
    static readonly OKTA = "OKTAAPIs";
    static readonly SAP_GATEWAY = "SAPGateway";
    static readonly MSGRAPH = "MSGraphAPIs";
}

export abstract class HTTPMETHOD {
    static readonly GET = "GET";
    static readonly POST = "POST";
    static readonly PATCH = "PATCH";
    static readonly PUT = "PUT";
    static readonly DELETE = "DELETE";
}

export abstract class MSGRAPH {
    static readonly URL = {
        SENDMAIL: "/users/<user GUID here>/sendMail"
    };
}

export abstract class SYSTEM {
    static readonly SYDNEYTIMEZONE = "Australia/Sydney";
    static readonly BTP_SUBACCOUNT_IDS: { [key: string]: string } = {
        "4de9d3d7-a5d0-4b48-8996-037458cc47cc": "DEV",
        "e3ed3683-2465-4e6c-ba1c-801f1a2fa13f": "QAS",
        "ffe96fcd-1f32-42a6-b6e5-b71da4b807c1": "PROD"
    };
}
