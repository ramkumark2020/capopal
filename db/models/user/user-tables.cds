namespace opal.esourcing;

using {
    cuid,
    managed
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Users : cuid, managed, db.UserDetails {}

entity BTPIASUsers : cuid, db.UserDetails {
    userGroup   : Association to many BTPIASUsersGroups
                      on userGroup.user = $self;
    iasUserType : String;

}

entity BTPIASUsersGroups {
    key groupId   : String;
        groupName : String;
    key user      : Association to BTPIASUsers;
}
