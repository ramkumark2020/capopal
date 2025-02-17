namespace opal.esourcing;

using {
    cuid,
    managed
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Contracts : cuid, managed {
    vendor                                :      Association to db.Vendors not null;
    status                                :      Association to db.ContractStatusVH default 'DRAFT';
    contractName                          :      String(255)           @title: 'Contract Name';
    isExecutedContract                    :      Boolean               @title: 'Executed Contract';
    effectiveDate                         :      DateTime              @title: 'Effective Date';
    expirationDate                        :      DateTime              @title: 'Expiration Date';
    isConfidential                        :      Boolean               @title: 'Is Confidential';
    isExtended                            :      Boolean default false @title: 'Is Extended';
    extendedOn                            :      DateTime              @title: 'Extended On';
    contractValue                         :      db.DollarValue;
    contractTerm                          :      Integer               @title: 'Contract Term';
    copyFrom                              :      Association to Contracts;
    contractType                          :      Association to db.ContactTypeVH;
    contractHierarchy                     :      Association to db.ContractHierarchyVH;
    procurementCategory                   :      Association to db.ProcurementCategoryVH;
    sites                                 :      Composition[1, * ] of ContractSites
                                                     on sites.contract = $self;
    businessUnits                         :      Composition[1, * ] of ContractBusinessUnits
                                                     on businessUnits.contract = $self;
    regions                               :      Composition[1, * ] of ContractRegions
                                                     on regions.parent = $self;
    contractSize                          :      Association to db.ContractSizeVH;
    briefDescription                      :      String(100)           @title: 'Brief Description';
    lawyerReview                          :      Association to db.Users;
    isOpalPrecedent                       :      Boolean               @title: 'Opal Precedent';
    isDepartureFromOpalPrecedent          :      Boolean               @title: 'Departure From Opal Precedent';
    isPriceReview                         :      Boolean               @title: 'Price Review';
    priceReviewFrequency                  :      String(25)            @title: 'Price Review Frequency';
    priceReveiwMechanism                  :      String(25)            @title: 'Price Review Mechanism';
    maxPotentialLiability                 :      String(25)            @title: 'Max Potential Liability';
    isStandardIndemnityClause             :      Boolean               @title: 'Standard Indemnity Clause';
    provideIndemnityClause                :      String(100)           @title: 'Provided Indemnity Clause Details';
    isCompetitiveClause                   :      Boolean               @title: 'Competitive Clause';
    isConsequentialLossExclude            :      Boolean               @title: 'Consequential Loss Exclude';
    consequentialLosssParties             :      Composition of many ContractWhichParties
                                                     on consequentialLosssParties.parent = $self;
    isBindingContract                     :      Boolean               @title: 'Binding Contract';
    isForceMajeure                        :      Boolean               @title: 'Force Majeure';
    isIntellectualProperty                :      Boolean               @title: 'Intellectual Property';
    isExtensionOrRenewalClause            :      Boolean               @title: 'Extension Or Renewal Clause';
    clauseDuration                        :      String(25)            @title: 'Clause Duration';
    isExclusiveContract                   :      Boolean               @title: 'Exclusive Contract';
    isRebate                              :      Boolean               @title: 'Rebate';
    rebateFrequency                       :      String(25)            @title: 'Rebate Frequency';
    firstRebateDate                       :      Date                  @title: 'First Rebate Date';
    isNonStandardInsuranceReq             :      Boolean               @title: 'Non Standard Insurance Requried';
    insuranceDescription                  :      String(255)           @title: 'Insurance Description';
    signOnBonus                           :      Integer               @title: 'Sign On Bonus';
    savings                               :      Integer               @title: 'Savings';
    stakeholders                          :      Composition of many ContractStakeholders
                                                     on stakeholders.contract = $self;
    documents                             :      Association to many ContractReferenceDocuments
                                                     on documents.contract = $self;
    // Virtual fields
    virtual assignedToTeam                :      String;
    virtual businessUnitKeys              : many String;
    virtual regionsKeys                   : many String;
    virtual sitesKeys                     : many String;
    virtual consequentialLosssPartiesKeys : many String;
}

entity ContractSites : managed {
    key contract    : Association to Contracts;
    key code        : db.Code;
        description : String(255);
}

entity ContractBusinessUnits : managed {
    key contract    : Association to Contracts;
    key code        : db.Code @title: 'Business Unit Code';
        description : Association to one db.BusinessUnitVH
                          on description.code = code;
}

entity ContractRegions : managed {
    key parent      : Association to Contracts;
    key code        : db.Code @title: 'Region Code';
        description : Association to one db.RegionVH
                          on description.code = code;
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
    contract              : Association to Contracts;
    attachment            : Association to db.Attachments;
    isReviewedContractDoc : Boolean;
}
