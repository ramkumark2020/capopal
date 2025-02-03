namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

view DashboardContracts as
    select from db.Contracts {
        ID,
        contractName,
        contractHierarchy,
        contractType,
        contractValue,
        isConfidential,
        isExtended,
        procurementCategory,
        vendor.name as vendorName,
        vendor.ID   as vendorID,
        sites,
        status
    }
