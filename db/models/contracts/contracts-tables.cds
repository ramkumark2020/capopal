namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Contracts : cuid {
    vendor         : Association to db.Vendors;
    //Other Tracking Info
    isExtended     : Boolean;
    extendedOn     : DateTime;
    //General Info
    isConfidential : Boolean;
    copyFrom       : Association to Contracts;
    //Contract Details
    contractType   : db.ContractType;
}
