// export enum HttpMethod {
//     GET = "GET",
//     POST = "POST",
//     PUT = "PUT",
//     DELETE = "DELETE"
// }

// export enum TimeZone {
//     AU = "SYDNEYTIMEZONE"
// }

export enum AllowedMimeTypes {
    PDF = "application/pdf",
    DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    JPEG = "image/jpeg",
    PNG = "image/png",
    GIF = "image/gif",
    MP4 = "video/mp4",
    QUICKTIME = "video/quicktime",
    AVI = "video/x-msvideo",
    WEBM = "video/webm",
    ICON = "image/x-icon",
    BASE64 = "application/base64",
    PLAIN_TEXT = "text/plain"
}

export enum AllowedExtensions {
    PDF = "pdf",
    DOCX = "docx",
    PPTX = "pptx",
    XLSX = "xlsx",
    JPG = "jpg",
    JPEG = "jpeg",
    PNG = "png",
    GIF = "gif",
    MP4 = "mp4",
    MOV = "mov",
    AVI = "avi",
    WEBM = "webm",
    ICO = "ico",
    BASE64 = "base;64", // Note the semicolon, please confirm if this is correct.
    TXT = "txt"
}

export enum CertificateStatusPriorities {
    Active = 1,
    Expiring = 2,
    Expired = 3,
    NoCertificates = 999
}

export enum ContractStatusPriorities {
    Deleted = 1,
    Closed = 2,
    Expired = 3,
    Expiring = 4,
    Executed = 5,
    "Pending Approval" = 6,
    Draft = 7,
    Approved = 8,
    "No Contracts" = 999
}

export enum OpalUserType {
    internal = "internal",
    external = "external"
}

export enum ExternalVendorUserRole {
    Admin = "SourcingVendorAdmin",
    Representative = "SourcingVendorUser"
}

export enum UserTypes {
    SourcingManager = "Sourcing Manager",
    Lawyer = "Lawyer",
    VendorUsers = "Vendor Users",
    VendorAdmin = "Vendor Admin"
}

export enum PrequalificationStatus {
    NotInvited = "Not Invited",
    Invited = "Invited",
    Cancelled = "Cancelled",
    Disabled = "Disabled",
    Expired = "Expired",
    Prequalified = "Prequalified",
    Rejected = "Rejected",
    PendingApproval = "Pending Approval",
    Draft = "Draft",
    RFI = "Request for Information",
    Expiring = "Expiring"
}

export enum PrequalificationStatusPriorities {
    NotInvited = 0,
    Invited = 1,
    Draft = 2,
    Cancelled = 3,
    Disabled = 4,
    Rejected = 5,
    RFI = 6,
    PendingApproval = 7,
    Prequalified = 8,
    Expiring = 9,
    Expired = 10,
    None = 999
}

export enum QuestionnaireActions {
    Approve = "Approve",
    Reject = "Reject",
    RFI = "RFI"
}
