namespace opal.esourcing;

using {
    cuid,
    managed
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Contracts : cuid, managed {
    vendor              : Association to db.Vendors not null;
    isExtended          : Boolean default false             @title: 'Is Extended';
    extendedOn          : DateTime                          @title: 'Extended On';
    effectiveDate       : DateTime                          @title: 'Effective Date';
    expirationDate      : DateTime                          @title: 'Expiration Date';
    isConfidential      : Boolean                           @title: 'Is Confidential';
    copyFrom            : Association to Contracts;
    contractType        : String(100)                       @title: 'Contract Type';
    status              : db.ContractStatus default 'DRAFT' @title: 'Contract Status';
    contractName        : String(40)                        @title: 'Contract Name';
    contractHierarchy   : String(10)                        @title: 'Contract Hierarchy';
    procurementCategory : String(10)                        @title: 'Procurement Category';
    sites               : Association to many ContractSites
                              on sites.contract = $self;
    contractValue       : db.DollarValue;
    contractTerm        : String(4)                         @title: 'Contract Term';
    region              : String(10)                        @title: 'Region';
    businessUnit        : String(10)                        @title: 'Business Unit';
    contractSize        : String(10)                        @title: 'Contract Size';
}

entity ContractSites : managed {
    key contract    : Association to Contracts;
    key code        : db.Code;
        description : String(255);
}
