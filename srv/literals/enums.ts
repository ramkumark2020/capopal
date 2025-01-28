// export enum HttpMethod {
//     GET = "GET",
//     POST = "POST",
//     PUT = "PUT",
//     DELETE = "DELETE"
// }

export enum TimeZone {
    AU = "SYDNEYTIMEZONE"
}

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
    Valid = 1,
    Expiring = 2,
    Expired = 3,
    PendingApproval = 4,
    Rejected = 5,
    NoCertificates = 999
}

export enum ContractStatusPriorities {
    Closed = 1,
    Executed = 2,
    Approved = 3,
    PendingApproval = 4
}
