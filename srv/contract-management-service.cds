using opal.esourcing as db from '../db/schema';

@(requires: ['authenticated-user'])
@(path: 'contract-management')
service ContractManagementService {
  @readonly
  @cds.redirection.target
  entity Vendors             as projection on db.Vendors;

  @readonly
  entity ContractTypeVH      as projection on db.ContractTypeVH;

  @readonly
  entity ContractStatusVH    as projection on db.ContractStatusVH;

  @readonly
  entity ContractSizeVH      as projection on db.ContractSizeVH;

  @readonly
  entity RegionVH            as projection on db.RegionVH;

  @readonly
  entity DashboardContracts  as projection on db.DashboardContracts;

  @cds.redirection.target
  entity Contracts           as projection on db.Contracts;


  @readonly
  entity ProcurementCategory as
    projection on db.ProcurementCategory {
      parent,
      code,
      description.description
    };
}
