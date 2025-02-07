namespace opal.esourcing;

using {opal.esourcing as db} from '../../schema';

@readonly
view SourcingManagersVH as
    select from db.BTPIASUsers as Users {
        key Users.email,
            Users.firstName,
            Users.lastName,
            Users.name
    }
    where
        Users.userGroup.groupName = 'Sourcing Manager';
