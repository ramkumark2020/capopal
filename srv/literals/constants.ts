export abstract class DESTINATIONS {
    static readonly DEST = "DestinationService";
    static readonly IAS = "IAS_SCIM_Admin";
    static readonly OKTA = "OKTAAPIs";
    static readonly SAP_GATEWAY = "SAPGatewayBasicAuth";
    static readonly MSGRAPH = "MSGraphAPIs";
    static readonly DMS = "DocumentManagementService";
    static readonly CAP = "ESourcingCAPService";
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
    static readonly MAILBOX = "PrimarySmtpAddress";
}

export abstract class CONTENTTYPES {
    static readonly OKTA_CONTENTTYPE = "application/x-www-form-urlencoded";
    static readonly JSON_CONTENTTYPE = "application/json";
    static readonly IAS_CONTENTTYPE = "application/scim+json";
    static readonly IAS_XCONTENTTYPE = "nosniff";
    static readonly SOAP_CONTENTTYPE = "text/xml";
}
export abstract class SYSTEM {
    static readonly SYDNEYTIMEZONE = "Australia/Sydney";
    static readonly BTP_SUBACCOUNT_IDS: { [key: string]: string } = {
        "4de9d3d7-a5d0-4b48-8996-037458cc47cc": "DEV",
        "e3ed3683-2465-4e6c-ba1c-801f1a2fa13f": "QAS",
        "ffe96fcd-1f32-42a6-b6e5-b71da4b807c1": "PROD"
    };
}
export abstract class SERVERMESSAGES {
    static readonly UNEXPECTED_ERROR = "An expected error occurred, please try again. if the issue persists, contact support team.";
    static readonly FORBIDDEN = "Forbidden";
    static readonly UNKNOWN_ERROR = "Unknown Error";
    static readonly NO_AUTH = "You don't have enough authorization to process further";
    static readonly ILLEGAL_ATTACHMENT = "Illegal Attachment";
    static readonly DMS_UPLOAD_FAIL = "Failed to upload file";
    static readonly DMS_NO_FILE = "File not exist in DMS";
    static readonly DMS_DELETE_FAIL = "Error deleting attachment from DMS";
    static readonly NO_ATTACHMENT_FOUND = "No attachment found for ID";
    static readonly ATTACHMENT_ALREADY_EXIST = "Attachment already exists in DMS. Please delete the existing attachment before uploading a new one";
    static readonly ERROR_CREATING_ATTACHMENT = "Error creating attachment in DMS";
    static readonly ERROR_ONE_FILE_EXPECTED = "Exactly one file must be uploaded using form data";
    static readonly ERROR_READING_ATTACHMENT = "Error reading attachment in DMS";
}
export abstract class OPALCONSTANTS {
    static readonly EMAIL = "opalanz.com";
    static readonly ADMIN = "ADMIN";
    static readonly REPRESENTATIVE = "REPRESENTATIVE";
}

export abstract class IASUSERGROUPS {
    static readonly SOURCING_MGR = { ID: "PortfolioManager", DISPLAYNAME: "Portfolio Manager" };
    static readonly GM_SOURCING = { ID: "GMSourcing", DISPLAYNAME: "GM Sourcing" };
    static readonly SOURCING_TEAM = { ID: "SourcingTeam", DISPLAYNAME: "Sourcing Team" };
}

export abstract class XSSCOPES {
    static readonly CONTRACT_APPROVER_L1 = "ContractApprover";
    static readonly CONTRACT_APPROVER_L2 = "GMSourcing";
    static readonly CONTRACT_VIEWER = "ContractViewer";
    static readonly VENDOR_MANAGER = "SourcingVendorManager";
    static readonly VENDOR_COORDINATOR = "SourcingVendorCoordinator";
    static readonly QUESTIONNAIRE_APPROVER = "QuestionnaireApprover";
    static readonly HEALTH_SAFETY_APPROVER = "HealthSafetyApprover";
    static readonly ENVIRONMENT_APPROVER = "EnvironmentalApprover";
    static readonly PROCUEMENT_APPROVER = "ProcurementApprover";
    static readonly VENDOR_USER = "SourcingVendorUser";
    static readonly VENDOR_ADMIN = "SourcingVendorAdmin";
}

export abstract class QUESTIONNAIREDOCTYPES {
    static readonly OPAL_SUPPLIER_CODE_OF_CONDUCT = "OPAL_SUPPLIER_CODE_OF_CONDUCT";
    static readonly HSSE_PERFORMANCE = "HSSE_PERFORMANCE";
    static readonly MGMT_DISPOSAL_WASTE = "MGMT_DISPOSAL_WASTE";
}
export abstract class JOBSCHEDULER {
    static readonly RECURRING_TYPE = "recurring";
    static readonly ONE_TIME_TYPE = "one-time";
    static readonly DAILY_JOB_NAME = "DailyOnceADayJob";
    static readonly DAILY_JOB_CRON = "8.00pm";
}
