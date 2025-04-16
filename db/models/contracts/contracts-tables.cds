namespace opal.esourcing;

using {
    cuid,
    managed
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Contracts : cuid, managed {
            aribaContractID               : String;
            parentContract                : Association to Contracts;
            copyFrom                      : Association to Contracts;
            vendor                        : Association to db.Vendors not null;
            status                        : Association to db.ContractStatusVH default 'DRAFT';
            submittedBy                   : Association to db.BTPIASUsers;
            contractName                  : String(255)           @title: 'Contract Name';
            isExecutedContract            : Boolean               @title: 'Executed Contract';
            effectiveDate                 : Date                  @title: 'Effective Date';
            expirationDate                : Date                  @title: 'Expiration Date';
            isConfidential                : Boolean               @title: 'Is Confidential';
            isExtended                    : Boolean default false @title: 'Is Extended';
            extendedOn                    : DateTime              @title: 'Extended On';
            contractValue                 : db.DollarValue;
            contractCurrency              : String(3)             @title: 'Contract Currency';
            contractTerm                  : Integer               @title: 'Contract Term';
            contractType                  : Association to db.ContractTypeVH;
            contractHierarchy             : Association to db.ContractHierarchyVH;
            procurementCategories         : Composition[1, * ] of db.ContractProcurementCategories
                                                on procurementCategories.contract = $self;
            portfolioCategories           : Composition[1, * ] of ContractPortfolioCategories
                                                on portfolioCategories.contract = $self;
            sites                         : Composition[1, * ] of ContractSites
                                                on sites.contract = $self;
            businessUnits                 : Composition[1, * ] of ContractBusinessUnits
                                                on businessUnits.contract = $self;
            regions                       : Composition[1, * ] of ContractRegions
                                                on regions.contract = $self;
            contractSize                  : Association to db.ContractSizeVH;
            briefDescription              : String(100)           @title: 'Brief Description';
            lawyerReview                  : String(100)           @title: 'Lawyer Review';
            isOpalPrecedent               : Boolean               @title: 'Opal Precedent';
            isDepartureFromOpalPrecedent  : Boolean               @title: 'Departure From Opal Precedent';
            isPriceReview                 : Boolean               @title: 'Price Review';
            priceReviewFrequency          : Association to db.PriceReviewFrequencyVH;
            priceReveiwMechanism          : String(25)            @title: 'Price Review Mechanism';
            maxPotentialLiability         : String(25)            @title: 'Max Potential Liability';
            isStandardIndemnityClause     : Boolean               @title: 'Standard Indemnity Clause';
            provideIndemnityClause        : String(100)           @title: 'Provided Indemnity Clause Details';
            isCompetitiveClause           : Boolean               @title: 'Competitive Clause';
            isConsequentialLossExclude    : Boolean               @title: 'Consequential Loss Exclude';
            consequentialLosssParties     : Association to db.PartiesVH;
            isBindingContract             : Boolean               @title: 'Binding Contract';
            isForceMajeure                : Boolean               @title: 'Force Majeure';
            isIntellectualProperty        : Boolean               @title: 'Intellectual Property';
            isExtensionOrRenewalClause    : Boolean               @title: 'Extension Or Renewal Clause';
            clauseDuration                : String(25)            @title: 'Clause Duration';
            isExclusiveContract           : Boolean               @title: 'Exclusive Contract';
            isRebate                      : Boolean               @title: 'Rebate';
            rebateFrequency               : Association to db.RebateReviewFrequencyVH;
            firstRebateDate               : Date                  @title: 'First Rebate Date';
            isNonStandardInsuranceReq     : Boolean               @title: 'Non Standard Insurance Requried';
            insuranceDescription          : String(255)           @title: 'Insurance Description';
            signOnBonus                   : Integer               @title: 'Sign On Bonus';
            savings                       : Integer               @title: 'Savings';
            stakeholders                  : Composition of many ContractStakeholders
                                                on stakeholders.contract = $self;
            documents                     : Association to many ContractReferenceDocuments
                                                on documents.contract = $self;
            changeLogs                    : Composition of many ContractChangeLog
                                                on changeLogs.contract = $self;
            // Virtual fields
    virtual assignedToTeam                : String;
    virtual businessUnitKeys              : String;
    virtual regionsKeys                   : String;
    virtual sitesKeys                     : String;
    virtual procurementCategoryKeys       : String;
    virtual portfolioCategoryKeys         : String;
    virtual consequentialLosssPartiesKeys : String;
    virtual approvers                     : many db.ContractApprovers;
            isMigrated                    : Boolean default false;
}

entity ContractProcurementCategories : managed {
    key contract    : Association to Contracts;
    key code        : db.Code @title: 'Proucurement Category Code';
        description : Association to one db.ProcurementCategoryVH
                          on description.code = code;
}

entity ContractPortfolioCategories : managed {
    key contract    : Association to Contracts;
    key code        : db.Code @title: 'Portfolio Category Code';
        description : Association to one db.PortfolioCategoryVH
                          on description.code = code;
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
    key contract    : Association to Contracts;
    key code        : db.Code @title: 'Region Code';
        description : Association to db.RegionVH
                          on description.code = code;
}

entity ContractStakeholders : cuid, managed {
    contract : Association to Contracts;
    user     : Association to db.BTPIASUsers;
}

entity ContractReferenceDocuments : cuid, managed {
    contract     : Association to Contracts;
    attachment   : Association to db.Attachments;
    documentType : Association to db.ContractDocTypesVH;
}

entity ContractChangeLog : cuid, managed {
    contract    : Association to Contracts;
    user        : Association to db.BTPIASUsers;
    lastStatus  : Association to db.ContractStatusVH;
    newStatus   : Association to db.ContractStatusVH;
    actionTitle : String(100);
    notes       : db.ContractComment;
}
