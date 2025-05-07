namespace opal.esourcing;

using {opal.esourcing as db} from '../../schema';

view ContractsOverview as
    select from db.Contracts {
        ID,
        createdAt,
        createdBy,
        modifiedAt,
        modifiedBy,
        status.code                   as status,
        status.description            as statusDescription,
        contractName,
        isConfidential,
        contractHierarchy.code        as contractHierarchy,
        contractHierarchy.description as contractHierarchyDescription,
        contractType.code             as contractType,
        contractType.description      as contractTypeDescription,
        contractSize.code             as contractSize,
        contractSize.description      as contractSizeDescription,
        contractValue,
        vendor.name                   as vendorName     : db.VendorName @title: 'Vendor Name',
        vendor.ID                     as vendorID,
        sites,
        regions,
        procurementCategories,
        portfolioCategories,
        businessUnits,
        effectiveDate,
        expirationDate,
        contractTerm,
        stakeholders,
        case
            when
                status.code = 'GMSOURCINGREVIEW'
            then
                'GMSourcing'
            when
                status.code = 'PENDINGAPPROVAL'
            then
                'PortfolioManager'
            else
                'SourcingTeam'
        end                           as assignedToTeam : String,
    }
    order by
        createdAt desc;
