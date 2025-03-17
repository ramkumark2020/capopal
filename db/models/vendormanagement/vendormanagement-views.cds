namespace opal.esourcing;


using {opal.esourcing as db} from '../../schema';


view VendorOverview as
    select from db.Vendors as v
    left outer join db.VendorQuestionnaire as vq
        on v.ID = vq.vendor.ID
    left outer join db.QuestionnaireResults as qr
        on vq.ID = qr.vendorQuestionnaire.ID
    left outer join db.QuestionnaireDepartmentStatus as qds
        on qr.ID = qds.questionnaireResults.ID
    left join db.QuestionnaireDepartments as qd
        on  qds.departmentId      = qd.departmentId
        and qd.isActualDepartment = true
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
            ''                as contractStatus    : String,
            ''                as certificateStatus : String,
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
