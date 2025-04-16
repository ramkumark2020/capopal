import { UUID } from "crypto";
import { Readable } from "stream";
import { DateTime } from "luxon/src/datetime";
import { BTPIASUser, BTPIASUsersGroup, BTPIASUsersGroups, QuestionnaireFieldVH } from "#cds-models/opal/esourcing";
import {
    MasterData,
    QuestionnaireDepartment,
    QuestionnaireQuestion,
    QuestionnaireSection,
    QuestionnaireTemplate
} from "#cds-models/ManageMasterDataService";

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

interface SAPUserExtension {
    mailVerified: boolean;
    loginTime: DateTime;
}

interface IASUserGroupExtension {
    name: string;
    additionalId: string;
}

export interface UserAndGroups {
    btpIASUsers: BTPIASUser[];
    btpIASUsersGroups: BTPIASUsersGroup[];
}

export interface UserAndGroup {
    btpIASUsers: BTPIASUser;
    btpIASUsersGroups: BTPIASUsersGroups;
}
export interface IASUserType {
    "urn:ietf:params:scim:schemas:extension:sap:2.0:User": SAPUserExtension;
    id: UUID;
    email: string;
    name: IASUserName;
    displayName: string;
    userType: string;
    userId: string;
    active: boolean;
    organization: string;
    createdOn: DateTime;
    phoneNumbers: IASUserPhone[];
    emails: IASUserEmail[];
    groups: IASUserGroups[];
    addresses: string[];
    emailVerified: boolean;
    lastLogin: string;
    meta: IASUserMeta;
}

export type UserPhones = UserPhone;

export interface RoleType {
    roleName?: string;
    technicalName?: string;
    roleCategory?: string;
    userType?: string;
    RoleName?: string;
    TechnicalName?: string;
    RoleCategory?: string;
    UserType?: string;
    roleID?: string;
    RoleID?: string;
}
export interface UserAddress {
    primary: boolean;
    streetAddress: string;
    locality: string;
    postalCode: string;
    country: string;
    type: string;
}

export type UserAddresses = UserAddress;

export type IASGroup = {
    id: UUID;
    displayName: string;
    "urn:sap:cloud:scim:schemas:extension:custom:2.0:Group": IASUserGroupExtension;
};

export type IASGroupUsers = {
    groupId: string;
    userId: string;
};
export interface IASUserEmail {
    value: string;
    primary: boolean;
}
export interface IASUserGroups {
    value: string;
    display: string;
}
export interface IASUserMeta {
    "groups.cnt": number;
    created: DateTime;
}

export interface IASUserPhone {
    value: string;
    primary: boolean;
    type: string;
}

export type IASGroupMember = {
    id: UUID;
    name: IASUserName;
    displayName: string;
    members: string;
};

export interface IASUserName {
    familyName: string;
    givenName: string;
}

export interface UserName {
    givenName: string;
    familyName: string;
}

export interface UserEmail {
    value: string;
    primary: boolean;
}

export interface UserPhone {
    value: string;
    primary: boolean;
    type: string;
}

export type UserEmails = UserEmail;

export type MyError = {
    code?: string;
    message?: string;
    response: {
        data: {
            detail: string;
        };
    };
};

export type QuestionnaireMasterDataTemplate = {
    template: QuestionnaireTemplate[];
    departments: QuestionnaireDepartment[];
    sections: QuestionnaireSection[];
    questions: QuestionnaireQuestion[];
    valueHelps: QuestionnaireFieldVH[];
};

export type MasterDataUpload = {
    masterData: MasterData[];
};

export interface DocumentDetails {
    fileName: string;
    mimeType: string;
    content: Buffer;
}

export interface QuestionAnswers {
    questionnaireResults_ID: string;
    departmentId: string; // Replace with appropriate type
    questionId: string; // Replace with appropriate type
    comments: string; // Adjust length constraints in validation logic
    inputValue: string; // Adjust length constraints in validation logic
    textAreaValue: string; // Adjust length constraints in validation logic
    booleanValue: boolean;
    isSubmit: boolean;
    isSubmitAll: boolean;
    responseOptionValue: string; // Replace with appropriate type
    multiSelectValues: Array<{ parent: string }>; // Replace with appropriate type
    certificate: { parentId: string }; // Replace with appropriate type
    attachment: { parentId: string }; // Replace with appropriate type
}
