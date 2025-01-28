using opal.esourcing as db from '../db/schema';

// @(requires: [
//     'authenticated-user',
//     'system-user'
// ])
@(path: 'vendor-management')
service VendorManagementService {
    entity Vendors                as projection on db.Vendors;
    entity Users                  as projection on db.Users;
    entity Attachments                   as projection on db.Attachments;
          
    @cds.redirection.target
    entity VendorCertficates as projection on db.VendorCertficatesStatus;
    
    @cds.redirection.target
    entity VendorOverview as 
            projection on db.Vendors {
                *,
                'Expiring' as contractStatus : String,
                'Valid' as certificateStatus : String,                
            }excluding {
                createdAt,
                createdBy,
                modifiedAt,
                modifiedBy
            } 
      
    entity ProcurementCategoryVH as projection on db.ProcurementCategoryVH;
    entity BusinessUnitVH as projection on db.BusinessUnitVH;
    entity RegionVH as projection on db.RegionVH;
    entity PrequalificationStatusVH as projection on db.PrequalificationStatusVH;
    entity CerticateTypeVH as projection on db.CerticateTypeVH;
    entity ContactTypeVH as projection on db.ContactTypeVH;
    entity EstAnnualSupplierSpendVH as projection on db.EstAnnualSupplierSpendVH;
    entity PreferredSupplierVH as projection on db.PreferredSupplierVH;
    entity FinancialRatingVH as projection on db.FinancialRatingVH;
    entity EmployeeRoleVH as projection on db.EmployeeRoleVH;
    entity ContractTypeVH as projection on db.ContractTypeVH;
    entity ContractStatusVH as projection on db.ContractStatusVH;
    entity ContractSizeVH as projection on db.ContractSizeVH;
    entity PriceReviewFrequencyVH as projection on db.PriceReviewFrequencyVH;
    entity PartiesVH as projection on db.PartiesVH;
    entity RebateReviewFrequencyVH as projection on db.RebateReviewFrequencyVH;

    action updateStatusesAndSendNotification()
}
@(path: 'job-scheduler')
@(requires: 'system-user')
@(restrict: [{
  grant: '*',
  to   : 'SchedulerJob'
}])
service jobscheduler {  
  action updateStatusesAndSendNotification();  
}
