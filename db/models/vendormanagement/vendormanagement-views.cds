namespace opal.esourcing;


using {opal.esourcing as db} from '../../schema';


view VendorOverview as
    select from db.Vendors as v
    left outer join db.VendorActiveQuestionnaire as vq
        on v.ID = vq.vendor.ID
    left outer join db.QuestionnaireResults as qr
        on vq.ID = qr.vendorQuestionnaire.ID
    left outer join db.QuestionnaireDepartmentStatus as qds
        on qr.ID = qds.questionnaireResults.ID
    left join db.QuestionnaireDepartments as qd
        on  qds.departmentId      = qd.departmentId
        and qd.isActualDepartment = true
        and qd.template.ID        = vq.templateId
    distinct {
        key v.ID,
        key qd.departmentId,
            qds.status        as departmentStatus            : String,
            vq.templateId,
            vq.status,
            vq.questionnaireResults,
            v.isMigrated,
            *,
            vq.templateName,
            qd.departmentName as departmentName              : String,
            case
                when
                    v.isActive = false
                then
                    'Disabled'
                else
                    vq.status
            end               as preQualificationStatus      : String,
            v.certificateStatus,
            v.contractStatus,
            ''                as sitesValues                 : String,
            ''                as businessUnitsValues         : String,
            ''                as procurementCategoriesValues : String,
            ''                as portfolioCategoriesValues   : String,
            ''                as sourcingManagersValues      : String,
            ''                as regionsValues               : String,
            vq.effectiveDate,
            vq.expirationDate
    }
    excluding {
        createdAt,
        createdBy,
        modifiedAt,
        modifiedBy
    };

view VendorActiveQuestionnaire as
    select from db.VendorQuestionnaire as vq {
        *,
        vq.vendor,
    }
    where
        vq.createdAt = (
            select max(createdAt) from db.VendorQuestionnaire as subVQ
            where
                subVQ.vendor.ID = vq.vendor.ID
        );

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
        vendor.ID,

    }
    excluding {
        createdAt,
        createdBy,
        modifiedAt,
        modifiedBy
    }
    where
        u.type = 'Vendor Users';

view VendorCertificates as
    select from db.Certificates as cert
    left outer join db.Vendors as vendor
        on cert.vendor.ID = vendor.ID
    left outer join db.VendorQuestionnaire as vq
        on vq.vendor.ID = vendor.ID
    {
        key cert.ID                          as ID,
            cert.vendor,
            cert.parentId,
            cert.status,
            cert.type,
            cert.effectiveDate,
            cert.expiryDate,
            cert.issuer,
            cert.certificateNumber,
            cert.certificateYear,
            cert.location,
            cert.description,
            cert.attachment,
            cert.certificateType,
            cert.certificateType.description as typeDescription,
    }
    where
        vq.status = 'Prequalified';
