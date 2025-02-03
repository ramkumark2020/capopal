namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Contracts : cuid {
    vendor         : Association to db.Vendors;    
    isExtended     : Boolean;
    extendedOn     : DateTime;    
    isConfidential : Boolean;
    copyFrom       : Association to Contracts;    
    contractType   : String(100);
    status : db.ContractStatus default 'DRAFT';
}
