using opal.esourcing as db from '../db/schema';
using {sap_gateway as external} from './external/sap-gateway.csn';

@(requires: [
  'SourcingVendorManager',
  'HealthSafetyApprover',
  'EnvironmentalApprover',
  'ProcurementApprover',
  'SourcingVendorCoordinator',
  'SourcingVendorViewer'

])
@(path: 'vendor-management')
service VendorManagementService {


                                      //************************************/
  //          Manageable Entities      */
  //************************************/
  @cds.redirection.target
                                      @(restrict: [
    {
      grant: ['*'],
      to   : [
        'SourcingVendorManager',
        'SourcingVendorCoordinator'
      ]
    },
    {
      grant: ['READ'],
      to   : [
        'HealthSafetyApprover',
        'EnvironmentalApprover',
        'ProcurementApprover',
        'SourcingVendorViewer'

      ]
    }
  ])
  entity Vendors                       as
    projection on db.Vendors {
      *,
      questionnaires            : Composition[1, * ] of VendorQuestionnaire
                                    on questionnaires.vendor.ID = ID,
      strategicSourcingManagers : Composition[1, * ] of db.UsersList
                                    on  strategicSourcingManagers.vendor.ID = ID
                                    and strategicSourcingManagers.type      = 'Sourcing Manager',
      users                     : Composition[1, * ] of db.UsersList
                                    on  users.vendor.ID = ID
                                    and users.type      = 'Vendor Users'
                                  }
                                    actions {

                                      @(restrict: [{
                                        grant: ['*'],
                                        to   : [
                                          'SourcingVendorCoordinator',
                                          'SourcingVendorManager'
                                        ]
                                      }])
                                      action blockVendor();
                                      @(restrict: [{
                                        grant: ['*'],
                                        to   : [
                                          'SourcingVendorCoordinator',
                                          'SourcingVendorManager'
                                        ]
                                      }])
                                      action unBlockVendor();
                                    };

  @(restrict: [
    {
      grant: ['*'],
      to   : [
        'SourcingVendorManager',
        'HealthSafetyApprover',
        'EnvironmentalApprover',
        'ProcurementApprover',
      ]
    },
    {
      grant: ['READ'],
      to   : [
        'SourcingVendorViewer',
        'SourcingVendorCoordinator',
      ]
    }
  ])
  entity Attachments                   as projection on db.Attachments;

  @(restrict: [
    {
      grant: ['*'],
      to   : [
        'SourcingVendorManager',
        'SourcingVendorCoordinator'
      ]
    },
    {
      grant: ['READ'],
      to   : [
        'HealthSafetyApprover',
        'EnvironmentalApprover',
        'ProcurementApprover',
        'SourcingVendorViewer',
      ]
    }
  ])
  entity VendorQuestionnaire           as projection on db.VendorQuestionnaire;

  @(restrict: [
    {
      grant: ['*'],
      to   : [
        'SourcingVendorManager',
        'SourcingVendorCoordinator'
      ]
    },
    {
      grant: ['READ'],
      to   : [
        'HealthSafetyApprover',
        'EnvironmentalApprover',
        'ProcurementApprover',
        'SourcingVendorViewer',
      ]
    }
  ])
  @cds.redirection.target
  entity UsersList                     as projection on db.UsersList;

  entity QuestionnaireAnswers          as projection on db.QuestionnaireAnswers;


  @cds.redirection.target
  entity Users                         as projection on db.BTPIASUsers;

  @cds.redirection.target
  entity VendorCertificates            as
    projection on db.VendorCertificates {
      *,
      certificateType.description as typeDescription,
      attachment : Association to one db.Attachments
                     on attachment.parentId = ID

      };

  @cds.redirection.target
  entity Certificates                  as
    projection on db.Certificates {
      *,
      certificateType.description as typeDescription,
      attachment : Association to one db.Attachments
                     on attachment.parentId = ID

      };

  entity QuestionnaireResults          as projection on db.QuestionnaireResults;
  entity QuestionnaireDepartmentStatus as projection on db.QuestionnaireDepartmentStatus;


  entity QuestionnaireDepartmentScores as
    projection on db.QuestionnaireDepartmentScores {
      *,
      departmentName.departmentName as departmentName,
    };

  entity QuestionnaireScores           as
    projection on db.QuestionnaireScores {
      *,
      scoringQuestion.scoringMaxRange,
      scoringQuestion.displayOrder,
      scoringQuestion.scoringQuestionFieldType,
      scoringQuestion.scoringMinRange,
      scoringQuestion.scoringQuestionDesc

    };

  entity QuestionnaireComments         as projection on db.QuestionnaireCommentsView;

  //************************************/
  //          Read Only Entities       */
  //************************************/

  @readonly
  entity QuestionnaireHeader           as projection on db.QuestionnaireHeader;

  @readonly
  entity ScoringTemplate               as projection on db.ScoringTemplate;

  @readonly
  @cds.redirection.target
  entity StatesVH                      as projection on db.StatesVH;

  @readonly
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

  @readonly
  entity QuestionnaireView             as
    projection on db.QuestionnaireView {
      *,
      attachment        : Association to one db.Attachments
                            on attachment.parentId = answerId,
      certificate       : Composition[1, 1] of db.Certificates
                            on certificate.parentId.ID = answerId,
      multiSelectValues : Composition[1, * ] of db.QuestionnaireMultiSelectField
                            on multiSelectValues.parent.ID = answerId
                          };

  @readonly
  entity QuestionnaireFieldVH          as
    projection on db.QuestionnaireFieldVH {
      *
    }
    order by
      displayOrder asc;

  @readonly
  @cds.redirection.target
  entity ProcurementCategory           as
    projection on db.ProcurementCategory {
      parent,
      code,
      description.description
    };

  @readonly
  @cds.redirection.target
  entity PortfolioCategory             as
    projection on db.PortfolioCategory {
      parent,
      code,
      description.description
    };


  @readonly
  @cds.redirection.target
  entity SecondarySapNumber            as projection on db.SecondarySapNumber;


  @readonly
  @cds.redirection.target
  entity BusinessUnit                  as
    projection on db.BusinessUnit {
      parent,
      code,
      description.description
    };

  @cds.redirection.target
  entity ContractBusinessUnits         as
    projection on db.ContractBusinessUnits {
      contract,
      code,
      description.description
    };

  @readonly
  @cds.redirection.target
  entity Region                        as
    projection on db.Region {
      parent,
      code,
      description.description
    };


  @readonly
  @cds.redirection.target
  entity VendorOverview                as
    projection on db.VendorOverview {
      *,
      questionnaires            : redirected to db.VendorQuestionnaire,
      strategicSourcingManagers : Composition[1, * ] of db.UsersList
                                    on  strategicSourcingManagers.vendor.ID = ID
                                    and strategicSourcingManagers.type      = 'Sourcing Manager',
      users                     : Composition[1, * ] of db.UsersList
                                    on  users.vendor.ID = ID
                                    and users.type      = 'Vendor Users'
                                  }
                                  excluding {
                                    createdAt,
                                    createdBy,
                                    modifiedAt,
                                    modifiedBy
                                  }

  @readonly
  entity ProcurementCategoryVH         as projection on db.ProcurementCategoryVH;

  @readonly
  entity PortfolioCategoryVH           as projection on db.PortfolioCategoryVH;

  @readonly
  entity BusinessUnitVH                as projection on db.BusinessUnitVH;

  @readonly
  entity RegionVH                      as projection on db.RegionVH;

  @readonly
  entity PrequalificationStatusVH      as projection on db.PrequalificationStatusVH;

  @readonly
  entity CertificateTypeVH             as projection on db.CertificateTypeVH;

  @readonly
  entity ContactTypeVH                 as projection on db.ContactTypeVH;

  @readonly
  entity EstAnnualSupplierSpendVH      as projection on db.EstAnnualSupplierSpendVH;

  @readonly
  entity PreferredSupplierVH           as projection on db.PreferredSupplierVH;

  @readonly
  entity FinancialRatingVH             as projection on db.FinancialRatingVH;

  @readonly
  entity EmployeeRoleVH                as projection on db.EmployeeRoleVH;

  @readonly
  entity ContractTypeVH                as projection on db.ContractTypeVH;

  @readonly
  entity ContractStatusVH              as projection on db.ContractStatusVH;

  @readonly
  entity ContractSizeVH                as projection on db.ContractSizeVH;

  @readonly
  entity PriceReviewFrequencyVH        as projection on db.PriceReviewFrequencyVH;

  @readonly
  entity PartiesVH                     as projection on db.PartiesVH;

  @readonly
  entity RebateReviewFrequencyVH       as projection on db.RebateReviewFrequencyVH;

  @readonly
  entity DeparmentStatusVH             as projection on db.DeparmentStatusVH;

  @readonly
  entity CertificationStatusVH         as projection on db.CertificationStatusVH;

  @readonly
  entity SourcingManagersVH            as projection on db.SourcingManagersVH;

  @readonly
  entity BusinessUnitManagerVH         as projection on db.BusinessUnitManagerVH;

  @readonly
  entity QuestionnaireTypeVH           as projection on db.QuestionnaireTypeVH;

  @readonly
  entity CountriesVH                   as projection on db.CountriesVH;

  @readonly
  entity EnvironmentalApprovers        as projection on db.EnvironmentalApprovers;

  @readonly
  entity ProcurementApprovers          as projection on db.ProcurementApprovers;

  @readonly
  entity HealthSafetyApprovers         as projection on db.HealthSafetyApprovers;


  //************************************/
  //          Actions                  */
  //************************************/

  function getActionPermissions() returns db.VendorManagementPermissions;

  @(restrict: [{
    grant: ['*'],
    to   : [
      'SourcingVendorManager',
      'SourcingVendorCoordinator'
    ]
  }])
  action   inviteToQuestionnaire(emails : array of String, templateId : UUID, vendorId : UUID, comments : db.Comment);

  @(restrict: [{
    grant: ['*'],
    to   : [
      'SourcingVendorManager',
      'SourcingVendorCoordinator'
    ]
  }])
  action   toggleUserStatus(activate : Boolean, email : String);

  @(restrict: [{
    grant: ['*'],
    to   : [
      'SourcingVendorManager',
      'HealthSafetyApprover',
      'EnvironmentalApprover',
      'ProcurementApprover'
    ]
  }])
  action   submitQuestionnaireActions(resultsId : UUID, departmentId : db.QuestionnaireId, action : String, comment : db.Comment);
}
