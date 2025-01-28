namespace opal.esourcing;

type VendorName   : String(100);
type UserName   : String(100);
type FirstName   : String(80);
type LastName   : String(80);
type Email        : String(255) @assert.format: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$';
type PhoneNumber : String (30);
type Title : String(20);
type QuestionnaireName : String (100);
type QuestionnaireVersion : String(10);
type Rating :  Integer @assert.range: [0, 100];
type Code : String(20);
type Description : String(100);

type MultiSelect {
    code : Code;
    description : Description;
}

@assert.range
type UserType : String enum {
    ![SourcingManager] = 'Sourcing Manager';
    ![Lawyer] = 'Lawyer';
    ![VendorUsers] = 'Vendor Users'
}


@assert.range
type Region : String enum {
    ![Australia] = 'Australia';
    ![NewZealand] = 'New Zealand';
}

@assert.range
type PreferredSupplierTier : String enum {
    ![Tier1] = 'Tier 1';
    ![Tier2] = 'Tier 2';
    ![Tier3] = 'Tier 3';
}

@assert.range 
type FinancialRatings : String enum {
    ![Low] = 'Low';
    ![Medium] = 'Medium';
    ![High] = 'High';
}

@asset.range
type PrequalificationStatus : String enum {
    ![Notinvited] = 'Not Invited';
    ![Invited] = 'Invited';
    ![Cancelled] = 'Cancelled';
    ![Disabled] = 'Disabled';
    ![Expired] = 'Expiring' ;
    ![Prequalified] = 'Prequalified';
    ![Rejected] = 'Rejected';
    ![PendingApproval] = 'PendingApproval';
    ![Draft] = 'Draft';
}


@asset.range
type CertificationStatus : String enum {            
    ![Expired] = 'Expiring' ;
    ![Valid] = 'Valid';
    ![Rejected] = 'Rejected';
    ![PendingApproval] = 'PendingApproval';
    ![Draft] = 'Draft';
}

@asset.range
type CertificationType : String enum {            
    ![QMS] = 'Quality Management System' ;
    ![SMS] = 'Safety Management System';
    ![EMS] = 'Environment Management System';
    ![PLI] = 'Public Liability Insurance';
    ![PII] = 'Professional Indemnity Insurance';
    ![WCI] = 'Workers Compensation Insurance';
    ![LHL] = 'Labour Hire Licence';
}
