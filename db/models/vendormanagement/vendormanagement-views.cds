namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';


view VendorCertficatesStatus as
    select from db.VendorCertificates {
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
                when
                    expiryDate < CURRENT_DATE
                then
                    'Expired'
                when
                    expiryDate < add_days(
                        CURRENT_DATE, 14
                    )
                then
                    'Expiring'
                else
                    'Active'
            end as status : String(50)
    };


view VendorOverview as
    select from db.Vendors as v {
        *,
        'Prequalificataion' as questionnaireType : String,
        'Expiring'          as contractStatus    : String,
        'Active'            as certificateStatus : String,
        'Draft'             as departmentStatus  : String,
        ''                  as departmentName    : String,
        null                as qaExpirationDate  : Date,
        null                as qaEffectiveDate   : Date,
    }
