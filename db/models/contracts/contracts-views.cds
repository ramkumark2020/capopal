namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

view DashboardContracts as
    select from db.Contracts {
        ID,
        status,
        contractName,
        contractHierarchy,
        contractType,
        contractValue,
        procurementCategory,
        vendor.name as vendorName : db.VendorName @title: 'Vendor Name',
        vendor.ID   as vendorID,
        sites,
        region,
        businessUnit,
        effectiveDate,
        expirationDate,
        contractTerm,
        contractSize
    }
