using opal.esourcing as db from '../db/schema';
using {sap_gateway as external} from './external/sap-gateway.csn';

@(requires: ['authenticated-user'])
@(path: 'contract-management')
service ContractManagementService {
  @readonly
  @cds.redirection.target
  entity Vendors               as
    projection on db.Vendors {
      ID,
      name,
      abnNumber,
      city,
      country,
      regions
    };

  @readonly
  entity ContractTypeVH        as projection on db.ContractTypeVH;

  @readonly
  entity AssignedToTeamVH {
    key code        : String;
    key description : String;
  };

  @readonly
  entity ContractHierarchyVH   as projection on db.ContractHierarchyVH;

  @readonly
  entity ContractsVH           as
    projection on db.Contracts {
      ID,
      contractName
    };

  @readonly
  entity ContractStatusVH      as projection on db.ContractStatusVH;

  @readonly
  entity ContractSizeVH        as projection on db.ContractSizeVH;

  @readonly
  entity RegionVH              as projection on db.RegionVH;

  @readonly
  entity ContractsOverview     as projection on db.ContractsOverview;

  @readonly
  @cds.persistence.skip
  entity SitesVH               as
    projection on external.PlantVH {
      Plant     as code,
      PlantDesc as description
    };


  @cds.redirection.target
  entity BusinessUnitVH        as projection on db.BusinessUnitVH;

  @readonly
  entity ProcurementCategoryVH as projection on db.ProcurementCategoryVH;

  @cds.redirection.target
  entity Contracts             as projection on db.Contracts;

  @cds.redirection.target
  entity ContractRegions       as
    projection on db.ContractRegions {
      parent,
      code,
      description.description
    };

  @cds.redirection.target
  entity ContractBusinessUnits as
    projection on db.ContractBusinessUnits {
      contract,
      code,
      description.description
    };
}
