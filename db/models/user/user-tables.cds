namespace opal.esourcing;

using {cuid} from '@sap/cds/common';
using {opal.esourcing as db} from '../../schema';


entity BTPIASUsers : cuid, db.UserDetails {
    userGroup   : Association to many BTPIASUsersGroups
                      on userGroup.user = $self;
    iasUserType : String;

}

entity BTPIASUsersGroups {
    key user     : Association to BTPIASUsers;
    key groupId  : String;
        iasGroup : Association to many BTPIASGroups
                       on iasGroup.groupId = groupId;
}

entity BTPIASGroups {
    key groupId          : String;
        groupName        : String;
        groupDisplayName : String;
}

entity ApprovedEmailUsers {
    key email : db.Email;
        name  : String;
}
