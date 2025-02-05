namespace opal.esourcing;

using {
    cuid,
    managed
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Contracts : cuid, managed {
    vendor              : Association to db.Vendors;
    isExtended          : Boolean;
    extendedOn          : DateTime;
    isConfidential      : Boolean;
    copyFrom            : Association to Contracts;
    contractType        : String(100);
    status              : db.ContractStatus default 'DRAFT';
    contractName        : String(40) @title: 'Contract Name';
    contractHierarchy   : String(10);
    procurementCategory : String(10);
    sites               : Association to many ContractSites
                              on sites.contract = $self;
    contractValue       : db.DollarValue;
}

entity ContractSites : managed {
    key contract    : Association to Contracts;
    key code        : db.Code;
        description : String(255);
}
