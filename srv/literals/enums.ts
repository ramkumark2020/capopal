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
    PLAIN_TEXT = "text/plain",
    MSG = "application/vnd.ms-outlook"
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
    TXT = "txt",
    MSG = "msg"
}

export enum CertificateStatusPriorities {
    NoCertificates = 0,
    Expiring = 2,
    Expired = 1,
    Active = 3
}

export enum ContractStatusPriorities {
    NO_CONTRACTS = 0,
    DELETED = 1,
    CLOSED = 2,
    EXPIRED = 3,
    EXPIRING = 4,
    EXECUTED = 5,
    DRAFT = 6,
    PENDING_APPROVAL = 7,
    APPROVED = 8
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
    Expiring = "Expiring",
    Approved = "Approved"
}

export enum PrequalificationStatusPriorities {
    NotInvited = 0,
    Invited = 1,
    Draft = 2,
    "Request for Information" = 3,
    "Pending Approval" = 4,
    Prequalified = 6,
    Expiring = 7,
    Expired = 8,
    Rejected = 9,
    Cancelled = 10,
    Disabled = 11,
    None = 999
}

export enum QuestionnaireActions {
    Approve = "Approve",
    Reject = "Reject",
    RFI = "Request for Information",
    RFIAction = "RFI"
}

export enum QuestionnaireDepartments {
    HEALTH_SAFETY = "HEALTH_SAFETY",
    ENVIRONMENT = "ENVIRONMENT",
    PROCUREMENT = "PROCUREMENT"
}

export enum CalculatedVendorStatus {
    CertificateStatus = "certificateStatus",
    ContractStatus = "contractStatus"
}
export enum DepartmentStatuses {
    Approved = "Approved",
    Rejected = "Rejected",
    RFI = "Request for Information"
}
