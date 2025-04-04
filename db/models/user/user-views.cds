namespace opal.esourcing;

using {opal.esourcing as db} from '../../schema';

@readonly
view SourcingManagersVH as
    select from db.BTPIASUsers as Users {
            concat(
                concat(
                    Users.firstName, ' '
                ), Users.lastName
            ) as name : db.DisplayName,
        key Users.email,
            Users.firstName,
            Users.lastName
    }
    where
        Users.userGroup.iasGroup.groupName = 'SourcingManager';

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
        Users.userGroup.iasGroup.groupName = 'SourcingLegalTeam';

@readonly
view EnvironmentalApprovers as
    select from db.BTPIASUsers as Users {
            concat(
                concat(
                    Users.firstName, ' '
                ), Users.lastName
            ) as name : db.DisplayName,
        key Users.email,
            Users.firstName,
            Users.lastName
    }
    where
        Users.userGroup.iasGroup.groupName = 'EnvironmentalApprover';

@readonly
view ProcurementApprovers as
    select from db.BTPIASUsers as Users {
            concat(
                concat(
                    Users.firstName, ' '
                ), Users.lastName
            ) as name : db.DisplayName,
        key Users.email,
            Users.firstName,
            Users.lastName
    }
    where
        Users.userGroup.iasGroup.groupName = 'ProcurementApprover';

@readonly
view HealthSafetyApprovers as
    select from db.BTPIASUsers as Users {
            concat(
                concat(
                    Users.firstName, ' '
                ), Users.lastName
            ) as name : db.DisplayName,
        key Users.email,
            Users.firstName,
            Users.lastName
    }
    where
        Users.userGroup.iasGroup.groupName = 'HealthSafetyApprover';

@readonly
view StakeHoldersList as
    select from db.BTPIASUsers as Users distinct {
            concat(
                concat(
                    Users.firstName, ' '
                ), Users.lastName
            ) as name : db.DisplayName,
        key Users.ID,
            Users.email,
            Users.firstName,
            Users.lastName
    }
    where
           Users.userGroup.iasGroup.groupName = 'SourcingLegalTeam'
        or Users.userGroup.iasGroup.groupName = 'SourcingManager'
        or Users.userGroup.iasGroup.groupName = 'SourcingTeam'
        or Users.userGroup.iasGroup.groupName = 'ContractApprover'
        or Users.userGroup.iasGroup.groupName = 'LegalApprover'
        or Users.userGroup.iasGroup.groupName = 'SourcingVendorViewer'
        or Users.userGroup.iasGroup.groupName = 'SourcingVendorCoordinator';
