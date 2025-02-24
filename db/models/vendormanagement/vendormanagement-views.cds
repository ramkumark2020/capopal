namespace opal.esourcing;


using {opal.esourcing as db} from '../../schema';


view VendorCertficatesStatus as
    select from db.Certificates as cert
    left outer join db.CertificateTypeVH as certType
        on cert.type = certType.code
    {
        key ID,
            vendor,
            type,
            issuer,
            effectiveDate,
            certificateYear,
            certificateNumber,
            location,
            comments,
            certType.description as certificateTypeDesc : String(100),
            attachments,
            expiryDate,
            parentId,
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
            end                  as status              : String(50)
    };


view VendorOverview as
    select from db.Vendors as v
    left outer join db.VendorQuestionnaire as vq
        on v.ID = vq.vendor.ID
    left outer join db.QuestionnaireResults as qr
        on vq.ID = qr.vendorQuestionnaire.ID
    left outer join db.QuestionnaireDepartmentStatus as qds
        on qr.ID = qds.questionnaireResults.ID
    left outer join db.QuestionnaireDepartments as qd
        on qds.departmentId = qd.departmentId
    {
        key v.ID,
        key qd.departmentId,
            qds.status        as departmentStatus  : String,
            vq.templateId,
            vq.status,
            vq.questionnaireResults,
            *,
            vq.templateName,
            qd.departmentName as departmentName    : String,
            'Expiring'        as contractStatus    : String,
            'Active'          as certificateStatus : String,
            vq.effectiveDate,
            vq.expirationDate,
            strategicSourcingManagers              : Composition[1, * ] of db.UsersList on strategicSourcingManagers.vendor.ID = ID
                                                     and                                   strategicSourcingManagers.type      = 'Sourcing Manager',
            users                                  : Composition[1, * ] of db.UsersList on users.vendor.ID = ID
                                                     and                                   users.type      = 'Vendor Users'
    }
    excluding {
        createdAt,
        createdBy,
        modifiedAt,
        modifiedBy
    };

view SourcingManagers as
    select from db.BTPIASUsers as u {
        *,
        concat(
            concat(
                u.firstName, ' '
            ), u.lastName
        ) as name : db.DisplayName,
        u.firstName,
        u.lastName
    }
    excluding {
        createdAt,
        createdBy,
        modifiedAt,
        modifiedBy
    }
    where
        u.userType = 'Sourcing Manager';

view VendorUsers as
    select from db.UsersList as u {
        *,
        vendor.ID
    }
    excluding {
        createdAt,
        createdBy,
        modifiedAt,
        modifiedBy
    }
    where
        u.type = 'Vendor Users';
