using opal.esourcing as db from '../db/schema';
using {sap_gateway as external} from './external/sap-gateway.csn';

@(requires: ['authenticated-user'])
@(path: 'vendor-management')
service VendorManagementService {
  @cds.redirection.target
  entity Vendors                       as
    projection on db.Vendors {
      *,
      questionnaires            : Composition[1, * ] of VendorQuestionnaire on questionnaires.vendor.ID = ID,
      strategicSourcingManagers : Composition[1, * ] of db.UsersList on strategicSourcingManagers.vendor.ID = ID
                                  and                                   strategicSourcingManagers.type      = 'Sourcing Manager',
      users                     : Composition[1, * ] of db.UsersList on users.vendor.ID = ID
                                  and                                   users.type      = 'Vendor Users'
    }
    actions {

      action blockVendor();
      action unBlockVendor();
    };


  entity Attachments                   as projection on db.Attachments;

  @cds.redirection.target
  entity VendorCertificateWithStatus   as projection on db.VendorCertficatesStatus;

  entity VendorQuestionnaire           as projection on db.VendorQuestionnaire;

  @cds.redirection.target
  entity UsersList                     as projection on db.UsersList;

  entity QuestionnaireAnswers          as projection on db.QuestionnaireAnswers;

  @cds.redirection.target
  entity ProcurementCategory           as
    projection on db.ProcurementCategory {
      parent,
      code,
      description.description
    };

  @cds.redirection.target
  entity BusinessUnit                  as
    projection on db.BusinessUnit {
      parent,
      code,
      description.description
    };

  @cds.redirection.target
  entity Region                        as
    projection on db.Region {
      parent,
      code,
      description.description
    };


  @cds.redirection.target
  entity VendorOverview                as
    projection on db.VendorOverview {
      *,
      questionnaires            : redirected to db.VendorQuestionnaire,
      strategicSourcingManagers : redirected to db.UsersList
        on strategicSourcingManagers.type = 'Sourcing Manager',
      users                     : redirected to db.UsersList
        on users.type = 'Vendor Users'
    }
    excluding {
      createdAt,
      createdBy,
      modifiedAt,
      modifiedBy
    }

  entity ProcurementCategoryVH         as projection on db.ProcurementCategoryVH;
  entity BusinessUnitVH                as projection on db.BusinessUnitVH;
  entity RegionVH                      as projection on db.RegionVH;
  entity PrequalificationStatusVH      as projection on db.PrequalificationStatusVH;
  entity CertificateTypeVH             as projection on db.CertificateTypeVH;
  entity ContactTypeVH                 as projection on db.ContactTypeVH;
  entity EstAnnualSupplierSpendVH      as projection on db.EstAnnualSupplierSpendVH;
  entity PreferredSupplierVH           as projection on db.PreferredSupplierVH;
  entity FinancialRatingVH             as projection on db.FinancialRatingVH;
  entity EmployeeRoleVH                as projection on db.EmployeeRoleVH;
  entity ContractTypeVH                as projection on db.ContractTypeVH;
  entity ContractStatusVH              as projection on db.ContractStatusVH;
  entity ContractSizeVH                as projection on db.ContractSizeVH;
  entity PriceReviewFrequencyVH        as projection on db.PriceReviewFrequencyVH;
  entity PartiesVH                     as projection on db.PartiesVH;
  entity RebateReviewFrequencyVH       as projection on db.RebateReviewFrequencyVH;
  entity DeparmentStatusVH             as projection on db.DeparmentStatusVH;
  entity CertificationStatusVH         as projection on db.CertificationStatusVH;
  entity SourcingManagersVH            as projection on db.SourcingManagersVH;
  entity BusinessUnitManagerVH         as projection on db.BusinessUnitManagerVH;
  entity QuestionnaireTypeVH           as projection on db.QuestionnaireTypeVH;
  entity CountriesVH                   as projection on db.CountriesVH;


  @cds.redirection.target
  entity Users                         as projection on db.BTPIASUsers;

  @cds.redirection.target
  entity StatesVH                      as projection on db.StatesVH;

  @cds.redirection.target
  entity DepartmentsVH                 as projection on db.DepartmentsVH;

  @readonly
  @cds.persistence.skip
  entity SitesVH                       as
    projection on external.PlantVH {
      Plant     as code,
      PlantDesc as description
    };

  @readonly
  @cds.persistence.skip
  entity VendorsSAPVH                  as
    projection on external.VendorVH {
      Vendor      as vendorId,
      VendorName  as vendorName,
      PurchaseOrg as purchaseOrg,
      ABN         as abnNumber,
      Street      as street,
      City        as city,
      Region      as region,
      PostCode    as postCode,
      Country     as country

    };


  entity QuestionnaireView             as
    projection on db.QuestionnaireView {
      *,
      attachment        : Association to one db.Attachments on attachment.parentId = answerId,
      certificate       : Composition[1, 1] of db.Certificates on certificate.parentId.ID = answerId,
      multiSelectValues : Composition[1, * ] of db.QuestionnaireMultiSelectField on multiSelectValues.parent.ID = answerId
    };

  entity QuestionnaireFieldVH          as
    projection on db.QuestionnaireFieldVH {
      *
    }
    order by
      displayOrder asc;

  entity Certificates                  as
    projection on db.Certificates {
      *,
      attachment : Association to one db.Attachments on attachment.parentId = ID
    };

  entity QuestionnaireResults          as projection on db.QuestionnaireResults;
  entity QuestionnaireDepartmentStatus as projection on db.QuestionnaireDepartmentStatus;
  entity QuestionnaireHeader           as projection on db.QuestionnaireHeader;
  entity QuestionnaireScores           as projection on db.QuestionnaireScores;
  entity ScoringTemplate               as projection on db.ScoringTemplate;

  entity QuestionnaireDepartmentScores as
    projection on db.QuestionnaireDepartmentScores {
      *,
      departmentName.departmentName as departmentName
    };

  action updateStatusesAndSendNotification();
  action fetchIASUsers();
  action toggleUserStatus(activate : Boolean, email : String);
  action sendEmail(email : String);
  action inviteToQuestionnaire(emails : array of String, templateId : UUID, vendorId : UUID, comments : String(1000));
}

@(path: 'job-scheduler')
@(requires: 'system-user')
@(restrict: [{
  grant: '*',
  to   : 'SchedulerJob'
}])
service jobscheduler {
  action updateStatusesAndSendNotification();
  action fetchIASUsers();
}
