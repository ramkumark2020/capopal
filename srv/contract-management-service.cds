using opal.esourcing as db from '../db/schema';
using {sap_gateway as external} from './external/sap-gateway.csn';

@(requires: [
  'SourcingTeam',
  'PortfolioManager',
  'GMSourcing',
  'ContractViewer',
])
@(path: 'contract-management')
service ContractManagementService {

  function getActionPermissions(contractId : String) returns db.ContractPermissions;

  //************************************/
  //          Manageable Entities      */
  //************************************/

      @cds.redirection.target
  entity Contracts                     as projection on db.Contracts
    actions {
      action copy()                                                                      returns String;
      action renew()                                                                     returns String;
      action extendContract()                                                            returns String;
      @(restrict: [{
        grant: ['*'],
        to   : ['ContractSubmitter']
      }])
      action submit()                                                                    returns String;
      action withdraw()                                                                  returns String;
      action execute()                                                                   returns String;
      action close()                                                                     returns String;
      action reopen()                                                                    returns String;
      @(restrict: [{
        grant: ['*'],
        to   : ['ContractApprover']
      }])
      action sourcingManagerApproval(isApproved : Boolean, comment : db.ContractComment) returns String;
      @(restrict: [{
        grant: ['*'],
        to   : ['GMSourcing']
      }])
      action gmSourcingApproval(isApproved : Boolean, comment : db.ContractComment)      returns String;
    };

  @cds.redirection.target
  entity ContractRegions               as
    projection on db.ContractRegions {
      contract,
      code,
      description.description
    };

  @cds.redirection.target
  entity ContractProcurementCategories as
    projection on db.ContractProcurementCategories {
      contract,
      code,
      description.description
    };

  @cds.redirection.target
  entity ContractPortfolioCategories   as
    projection on db.ContractPortfolioCategories {
      contract,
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

  @cds.redirection.target
  entity ContractSites                 as projection on db.ContractSites;

  @cds.redirection.target
  entity ContractStakeholders          as projection on db.ContractStakeholders;

  @cds.redirection.target
  entity ContractReferenceDocuments    as projection on db.ContractReferenceDocuments;

  @cds.redirection.target
  entity Attachments                   as projection on db.Attachments;

  //************************************/
  //          Read Only Entities       */
  //************************************/
  @readonly
  @cds.redirection.target
  entity Vendors                       as
    projection on db.Vendors {
      ID,
      name,
      abnNumber,
      city,
      country,
      regions
    };

  @readonly
  entity ContractTypeVH                as projection on db.ContractTypeVH;

  @readonly
  entity AssignedToTeamVH {
    key code        : String;
    key description : String;
  };

  @readonly
  entity ContractHierarchyVH           as projection on db.ContractHierarchyVH;

  @readonly
  entity ContractsVH                   as
    projection on db.Contracts {
      ID,
      contractName
    };

  @readonly
  entity ContractStatusVH              as projection on db.ContractStatusVH;

  @readonly
  entity ContractSizeVH                as projection on db.ContractSizeVH;

  @readonly
  entity RegionVH                      as projection on db.RegionVH;

  @readonly
  entity ContractsOverview             as projection on db.ContractsOverview;

  @readonly
  @cds.persistence.skip
  entity SitesVH                       as
    projection on external.PlantVH {
      Plant     as code,
      PlantDesc as description

    };


  @readonly
  entity BusinessUnitVH                as projection on db.BusinessUnitVH;

  @readonly
  @cds.redirection.target
  entity ProcurementCategoryVH         as projection on db.ProcurementCategoryVH;

  @readonly
  entity PortfolioCategoryVH           as projection on db.PortfolioCategoryVH;

  @readonly
  entity PriceReviewFrequencyVH        as projection on db.PriceReviewFrequencyVH;

  @readonly
  entity PartiesVH                     as projection on db.PartiesVH;

  @readonly
  entity RebateReviewFrequencyVH       as projection on db.RebateReviewFrequencyVH;

  @cds.redirection.target
  @readonly
  entity Users                         as projection on db.BTPIASUsers;

  @readonly
  entity StakeHolders                  as projection on db.StakeHoldersList;

  @readonly
  entity ContractDocTypesVH            as projection on db.ContractDocTypesVH;
}
