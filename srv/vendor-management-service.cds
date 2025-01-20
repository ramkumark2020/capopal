using opal.esourcing as db from '../db/schema';

// @(requires: [
//     'authenticated-user',
//     'system-user'
// ])
@(path: 'vendor-management')
service VendorManagementService {
    entity Vendors                as projection on db.Vendors;
    entity Users                  as projection on db.Users;
    entity Attachments                   as projection on db.Attachments;
   


    /**VALUE HELPS */
    @readonly
    entity ProcurementCategory    as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'PC';

    @readonly
    entity BusinessUnit           as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'BU';

    @readonly
    entity Region                 as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'REG';


    @readonly
    entity PrequalificationStatus as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'PQS';

    @readonly
    entity PreferredSupplier      as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'PS';

    @readonly
    entity FinancialRating        as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'FR';

    @readonly
    entity EstAnnualSupplierSpend as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'EASS';

    @readonly
    entity CerticateType          as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'CERT';

    @readonly
    entity ContactType            as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'CONT';

    @readonly
    entity EmployeeRole           as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'EMP';

    @readonly
    entity ContractType           as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'CONTRACTTYPE';

    @readonly
    entity ContractStatus         as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'CONTRACTSTATUS';

    @readonly
    entity ContractSize           as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'CONTRACTSIZE';

    @readonly
    entity PriceReviewFrequency   as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'PRF';

    @readonly
    entity Parties                as
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'PARTIES';

    @readonly
    entity RebateReviewFrequency  as 
        projection on db.MasterData {
            key code,
            description
        }
        where
                active   = true
            and category = 'RRF';
}
