using opal.esourcing as db from '../db/schema';

@(requires: ['authenticated-user'])
@(path: 'vendor-management')
service VendorManagementService {
  entity Vendors                     as
    projection on db.Vendors {
      *,
      questionnaire            : redirected to db.VendorQuestionnaire,
      strategicSourcingManager : redirected to db.SourcingManagers,
      users                    : redirected to db.VendorUsers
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
      questionnaire            : redirected to db.VendorQuestionnaire,
      strategicSourcingManager : redirected to db.SourcingManagers,
      users                    : redirected to db.VendorUsers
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
  entity SourcingManagers            as projection on db.SourcingManagers;

  @cds.redirection.target
  entity VendorUsers                 as projection on db.VendorUsers;

  @readonly
  entity BTPIASUsers                 as projection on db.BTPIASUsers;

  @cds.redirection.target
  entity StatesVH                    as projection on db.StatesVH;

  entity DepartmentsVH               as
    projection on db.QuestionnaireDepartments {
      DepartmentName,
      DepartmentID
    };

  action updateStatusesAndSendNotification();
  action fetchIASUsers();
  action toggleUserStatus(activate : Boolean, email : String);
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
