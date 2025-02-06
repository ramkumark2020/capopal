namespace opal.esourcing;

using {opal.esourcing as db} from '../../schema';

view DashboardContracts as
    select from db.Contracts {
        ID,
        status,
        contractName,
        contractHierarchy,
        contractType,
        contractSize,
        contractValue,
        procurementCategory,
        vendor.name as vendorName : db.VendorName @title: 'Vendor Name',
        vendor.ID   as vendorID,
        sites,
        regions,
        businessUnits,
        effectiveDate,
        expirationDate,
        contractTerm

    }
