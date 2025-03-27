namespace opal.esourcing;

type VendorID                  : String(10);
type VendorName                : String(100);
type ContractComment           : String(1000);
type Comment                   : String(1000);

type UserName {
    givenName  : String;
    familyName : String;
}

type UserID                    : String(7);
type DollarValue               : Decimal(19, 2);
type UserTypeLength            : String(25);
type RoleID                    : String(50);
type RoleName                  : String(255);
type DisplayName               : String(160);
type FullName                  : String(160);
type FirstName                 : String(80);
type LastName                  : String(80);
type Email                     : String(255) @assert.format: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$';
type PhoneNumber               : String(30);
type Title                     : String(20);
type QuestionnaireTemplateName : String(100);
type QuestionnaireVersion      : String(10);

type Rating                    : Integer @assert.range: [
    0,
    100
];

type Code                      : String(20);
type Description               : String(100);

aspect UserDetails {
    role          : String(100);
    email         : Email;
    name          : DisplayName;
    firstName     : FirstName;
    lastName      : LastName;
    displayName   : DisplayName;
    isActive      : Boolean;
    title         : Title;
    phoneNumber   : PhoneNumber;
    parentId      : UUID;
    userType      : UserType;
    emailVerified : Boolean default false;
    company       : String;
    countryCode   : String(3);
}


type IASUsersType              : array of IASUserEmail;

type IASUser {
    email       : String;
    name        : IASUserName;
    displayName : String;
    userType    : String;
    active      : Boolean;
    emails      : array of IASUserEmail;
    role        : String;
    id          : UUID;
}

type IASUserEmail {
    value   : String;
    primary : Boolean;
}

type IASUserName {
    familyName : String;
    givenName  : String;
}

@assert.range
type UserType                  : String enum {
    ![SourcingManager] = 'Sourcing Manager';
    ![Lawyer]          = 'Lawyer';
    ![VendorUsers]     = 'Vendor Users';
    ![VendorAdmin]     = 'Vendor Admin'

}

@assert.range
type PreferredSupplierTier     : String enum {
    ![Tier1]           = 'Tier 1';
    ![Tier2]           = 'Tier 2';
    ![Tier3]           = 'Tier 3';
}

@assert.range
type FinancialRatings          : String enum {
    ![Low]             = 'Low';
    ![Medium]          = 'Medium';
    ![High]            = 'High';
}

@asset.range
type PrequalificationStatus    : String enum {
    ![NotInvited]      = 'Not Invited';
    Invited            = 'Invited';
    Cancelled          = 'Cancelled';
    Disabled           = 'Disabled';
    Expired            = 'Expired';
    Prequalified       = 'Prequalified';
    Rejected           = 'Rejected';
    ![PendingApproval] = 'Pending Approval';
    Draft              = 'Draft';
    Expiring           = 'Expiring';
    RFI                = 'Request for Information';
    Approved           = 'Approved';
}

@asset.range
type ContractStatus            : String(20) enum {
    Draft              = 'DRAFT';
    Deleted            = 'DELETED';
    PendingApproval    = 'PENDINGAPPROVAL';
    LegalReview        = 'LEGALREVIEW';
    Approved           = 'APPROVED';
    Rejected           = 'REJECTED';
    Executed           = 'EXECUTED';
    Expired            = 'EXPIRED';
    Expiring           = 'EXPIRING';
    Closed             = 'CLOSED';
}

@asset.range
type CertificationStatus       : String enum {
    Expired            = 'Expired';
    Expiring           = 'Expiring';
    Active             = 'Active';
}

@asset.range
type CertificationType         : String enum {
    ![CERT01]          = 'Quality Management System';
    ![CERT02]          = 'Safety Management System';
    ![CERT03]          = 'Environment Management System';
    ![CERT04]          = 'Public Liability Insurance';
    ![CERT05]          = 'Professional Indemnity Insurance';
    ![CERT06]          = 'Workers Compensation Insurance';
    ![CERT07]          = 'Labour Hire Licence';
}

type ContractApprovers {
    code        : String;
    description : String;
    active      : Boolean; //currenly assigned to
}

type ContractPermissions {
    updatesAllowed   : Boolean;
    deleteAllowed    : Boolean;
    approveAllowed   : Boolean;
    rejectAllowed    : Boolean;
    withdrawAllowed  : Boolean;
    closeAllowed     : Boolean;
    reopenAllowed    : Boolean;
    executionAllowed : Boolean;
    copyAllowed      : Boolean;
    renewAllowed     : Boolean;
    extendAllowed    : Boolean;
}


type VendorManagementPermissions {
    healthAndSafetyApproveAllowed : Boolean;
    environmentalApproveAllowed   : Boolean;
    procurementApproveAllowed     : Boolean;
    allApproveAllowed             : Boolean;
    vendorCreationAllowed         : Boolean;
    inviteToQuestionnaireAllowed  : Boolean;
}

type VendorPortalInitialInfo {
    isVendorAdmin : Boolean;
    vendorId      : String
}
