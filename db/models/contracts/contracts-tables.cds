namespace opal.esourcing;

using {
    cuid,
    managed
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Contracts : cuid, managed {
    vendor                       : Association to db.Vendors not null;
    status                       : db.ContractStatus default 'DRAFT' @title: 'Contract Status';
    contractName                 : String(255)                       @title: 'Contract Name';
    effectiveDate                : DateTime                          @title: 'Effective Date';
    expirationDate               : DateTime                          @title: 'Expiration Date';
    isConfidential               : Boolean                           @title: 'Is Confidential';
    isExtended                   : Boolean default false             @title: 'Is Extended';
    extendedOn                   : DateTime                          @title: 'Extended On';
    contractValue                : db.DollarValue;
    contractTerm                 : Integer                           @title: 'Contract Term';
    copyFrom                     : Association to Contracts;
    contractType                 : db.Code                           @title: 'Contract Type';
    contractHierarchy            : db.Code                           @title: 'Contract Hierarchy';
    procurementCategory          : db.Code                           @title: 'Procurement Category';
    sites                        : Association to many ContractSites
                                       on sites.contract = $self;


    businessUnits                : Association to many ContractBusinessUnits
                                       on businessUnits.contract = $self;
    regions                      : Association to many ContractRegions
                                       on regions.parent = $self;
    contractSize                 : db.Code                           @title: 'Contract Size';
    briefDescription             : String(100)                       @title: 'Brief Description';
    lawyerReview                 : Association to db.Users           @title: 'Lawyer Review';
    isOpalPrecedent              : Boolean                           @title: 'Opal Precedent';
    isDepartureFromOpalPrecedent : Boolean                           @title: 'Departure From Opal Precedent';
    isPriceReview                : Boolean                           @title: 'Price Review';
    priceReviewFrequency         : String(25)                        @title: 'Price Review Frequency';
    priceReveiwMechanism         : String(25)                        @title: 'Price Review Mechanism';
    maxPotentialLiability        : String(25)                        @title: 'Max Potential Liability';
    isStandardIndemnityClause    : Boolean                           @title: 'Standard Indemnity Clause';
    isCompetitiveClause          : Boolean                           @title: 'Competitive Clause';
    isConsequentialLossExclude   : Boolean                           @title: 'Consequential Loss Exclude';
    consequentialLosssParties    : Association to many ContractWhichParties
                                       on consequentialLosssParties.parent = $self;
    isBindingContract            : Boolean                           @title: 'Is Binding Contract';
    isForceMajeure               : Boolean                           @title: 'Force Majeure';
    isIntellectualProperty       : Boolean                           @title: 'Intellectual Property';
    isExtensionOrRenewalClause   : Boolean                           @title: 'Extension Or Renewal Clause';
    clauseDuration               : String(25)                        @title: 'Clause Duration';
    isExclusiveContract          : Boolean                           @title: 'Exclusive Contract';
    isRebate                     : Boolean                           @title: 'Rebate';
    rebateFrequency              : String(25)                        @title: 'Rebate Frequency';
    firstRebateDate              : Date                              @title: 'First Rebate Date';
    isNonStandardInsuranceReq    : Boolean                           @title: 'Non Standard Insurance Requried';
    insuranceDescription         : String(255)                       @title: 'Insurance Description';
    signOnBonus                  : Integer                           @title: 'Sign On Bonus';
    savings                      : Integer                           @title: 'Savings';
    virtual assignedToTeam       : String;
    stakeholders                 : Association to many ContractStakeholders
                                       on stakeholders.contract = $self;
    reviewedContract             : Association to db.Attachments;
    referenceDocuments           : Association to many ContractReferenceDocuments
                                       on referenceDocuments.contract = $self;
}

entity ContractSites : managed {
    key contract    : Association to Contracts;
    key code        : db.Code;
        description : String(255);
}

entity ContractBusinessUnits : managed {
    key contract    : Association to Contracts;
    key code        : db.Code     @title: 'Business Unit Code';
        description : String(255) @title: 'Business Unit';
}

entity ContractRegions : managed {
    key parent      : Association to Contracts;
    key code        : db.Code;
        description : String(255);
}

entity ContractWhichParties : managed {
    key parent      : Association to Contracts;
    key code        : db.Code;
        description : String(255);
}

entity ContractStakeholders : cuid, managed {
    contract : Association to Contracts;
    name     : db.FullName;
    email    : db.Email;
}

entity ContractReferenceDocuments : cuid, managed {
    contract   : Association to Contracts;
    attachment : Association to db.Attachments;
}
