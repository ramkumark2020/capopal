namespace opal.esourcing;

using {cuid} from '@sap/cds/common';
using {opal.esourcing as db} from '../../schema';

entity Users : cuid {
    email : db.Email;
}
