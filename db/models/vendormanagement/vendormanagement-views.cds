namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';


view VendorCertficatesStatus as select from db.VendorCertificates {
    key ID,   
    vendor,
    type,
    issuer,
    effectiveDate,    
    certificateYear,
    certificateNumber,
    location,
    description,
    attachments,
    expiryDate,
    case 
        when expiryDate < CURRENT_DATE then 'Expired'
        when expiryDate < add_days(CURRENT_DATE, 14) then 'Expiring'
        else 'Active'
    end as status : String(50)
};

view VendorOverview as select from db.Vendors as v      
    {
         *,        
        'Prequalificataion' as questionnaireType : String,
        'Expiring' as contractStatus : String,
        'Active' as certificateStatus : String,  
        'Draft' as departmentStatus : String,
         null as qaExpirationDate : Date,
         null as qaEffectiveDate : Date,
    }


/**VALUE HELPS */

@readonly
view QuestionnaireTypeVH as select from db.VendorQuestionnaire 
    distinct {
        key questionnaireName as type : db.QuestionnaireName
    }

@readonly
view SourcingManagerVH as select from db.Users as Users distinct {   
    key ID,
    concat (Users.firstName, Users.lastName) as name : db.UserName
    } where 
        userType = 'Sourcing Manager' ;

@readonly
view BusinessUnitManagerVH as select from db.Vendors distinct {   
    key businessUnitManager as name : db.UserName,    
} 

@readonly
view ProcurementCategoryVH    as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'PC';

@readonly
view BusinessUnitVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'BU';

    @readonly
view RegionVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'REG';

@readonly
view PrequalificationStatusVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'PQS';

@readonly
view PreferredSupplierVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'PS';

@readonly
view FinancialRatingVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'FR';

@readonly
view EstAnnualSupplierSpendVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'EASS';

@readonly
view CertificateTypeVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'CERT';

@readonly
view ContactTypeVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'CONT';


@readonly
view EmployeeRoleVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'EMP';

@readonly
view ContractTypeVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'CONTRACTTYPE';

@readonly
view ContractStatusVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'CONTRACTSTATUS';

@readonly
view ContractSizeVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'CONTRACTSIZE';

@readonly
view PriceReviewFrequencyVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'PRF';

@readonly
view PartiesVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'PARTIES';

@readonly
view RebateReviewFrequencyVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'RRF';

@readonly
view CertificationStatusVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'CERTIFICATESTATUS';

@readonly
view DeparmentStatusVH           as
    select from db.MasterData {
        key code,
        description
    }
    where
            active   = true
        and category = 'DEPARTMENTSTATUS';