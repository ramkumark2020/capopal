using opal.esourcing as db from '../db/schema';
using {sap_gateway as external} from './external/sap-gateway.csn';

// @(requires: ['authenticated-user'])
// @(path: 'vendor-management')
service VendorManagementService {
  entity Vendors                     as
    projection on db.Vendors {
      *,
      questionnaires            : redirected to db.VendorQuestionnaire,
      strategicSourcingManagers : Composition[1, * ] of db.Users on strategicSourcingManagers.parentId = ID
                                  and                               strategicSourcingManagers.userType = 'Sourcing Manager',
      users                     : Composition[1, * ] of db.Users on users.parentId = ID
                                  and                               users.userType = 'Vendor Users'
    }
    actions {
      action blockVendor();
      action unBlockVendor();
    };

  entity Users                       as projection on db.Users;
  entity Attachments                 as projection on db.Attachments;
  entity VendorCertificateWithStatus as projection on db.VendorCertficatesStatus;

  @cds.redirection.target
  entity ProcurementCategory         as
    projection on db.ProcurementCategory {
      parent,
      code,
      description.description
    };

  @cds.redirection.target
  entity BusinessUnit                as
    projection on db.BusinessUnit {
      parent,
      code,
      description.description
    };

  @cds.redirection.target
  entity Region                      as
    projection on db.Region {
      parent,
      code,
      description.description
    };


  @cds.redirection.target
  entity VendorOverview              as
    projection on db.VendorOverview {
      *,
      questionnaires            : redirected to db.VendorQuestionnaire,
      strategicSourcingManagers : redirected to db.SourcingManagers,
      users                     : redirected to db.VendorUsers
    }
    excluding {
      createdAt,
      createdBy,
      modifiedAt,
      modifiedBy
    }

  entity ProcurementCategoryVH       as projection on db.ProcurementCategoryVH;
  entity BusinessUnitVH              as projection on db.BusinessUnitVH;
  entity RegionVH                    as projection on db.RegionVH;
  entity PrequalificationStatusVH    as projection on db.PrequalificationStatusVH;
  entity CertificateTypeVH           as projection on db.CertificateTypeVH;
  entity ContactTypeVH               as projection on db.ContactTypeVH;
  entity EstAnnualSupplierSpendVH    as projection on db.EstAnnualSupplierSpendVH;
  entity PreferredSupplierVH         as projection on db.PreferredSupplierVH;
  entity FinancialRatingVH           as projection on db.FinancialRatingVH;
  entity EmployeeRoleVH              as projection on db.EmployeeRoleVH;
  entity ContractTypeVH              as projection on db.ContractTypeVH;
  entity ContractStatusVH            as projection on db.ContractStatusVH;
  entity ContractSizeVH              as projection on db.ContractSizeVH;
  entity PriceReviewFrequencyVH      as projection on db.PriceReviewFrequencyVH;
  entity PartiesVH                   as projection on db.PartiesVH;
  entity RebateReviewFrequencyVH     as projection on db.RebateReviewFrequencyVH;
  entity DeparmentStatusVH           as projection on db.DeparmentStatusVH;
  entity CertificationStatusVH       as projection on db.CertificationStatusVH;
  entity SourcingManagersVH          as projection on db.SourcingManagersVH;
  entity BusinessUnitManagerVH       as projection on db.BusinessUnitManagerVH;
  entity QuestionnaireTypeVH         as projection on db.QuestionnaireTypeVH;
  entity CountriesVH                 as projection on db.CountriesVH;

  @readonly
  entity BTPIASUsers                 as projection on db.BTPIASUsers;

  @cds.redirection.target
  entity StatesVH                    as projection on db.StatesVH;

  @cds.redirection.target
  entity DepartmentsVH               as
    projection on db.QuestionnaireDepartments {
      departmentName,
      departmentId
    }
    where
      isActualDepartment = true;

  @readonly
  @cds.persistence.skip
  entity SitesVH                     as
    projection on external.PlantVH {
      Plant     as code,
      PlantDesc as description
    };

  @readonly
  @cds.persistence.skip
  entity VendorsSAPVH                as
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

  entity QuestionnaireDepartments    as
    projection on db.QuestionnaireDepartments {
      *,
      template.templateName
    };

  entity QuestionnaireSections       as projection on db.QuestionnaireSections;
  entity QuestionnaireQuestions      as projection on db.QuestionnaireQuestions;
  entity QuestionnaireView           as projection on db.QuestionnaireView;
  action updateStatusesAndSendNotification();
  action fetchIASUsers();
  action toggleUserStatus(activate : Boolean, email : String);
  action sendEmail(email : String)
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
