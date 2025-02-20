namespace opal.esourcing;

using {opal.esourcing as db} from '../../schema';

@readonly
view SourcingManagersVH as
    select from db.UsersList as Users {
            vendor.ID as ID,
            concat(
                concat(
                    Users.user.firstName, ' '
                ), Users.user.lastName
            )         as name : db.DisplayName,
        key Users.email,
            Users.user.firstName,
            Users.user.lastName
    }
    where
        Users.user.userGroup.groupName = 'Sourcing Manager';

@readonly
view LegalTeamUsers as
    select from db.BTPIASUsers as Users {
            concat(
                concat(
                    Users.firstName, ' '
                ), Users.lastName
            )        as name : db.DisplayName,
        key Users.email,
            Users.firstName,
            Users.lastName,
            Users.ID as ID
    }
    where
        Users.userGroup.groupName = 'Sourcing Legal Team';
