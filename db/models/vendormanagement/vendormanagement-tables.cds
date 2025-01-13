namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Vendors : cuid {
    name      : db.VendorName;
    contracts : Association to many db.Contracts
                    on contracts.vendor = $self;
}
