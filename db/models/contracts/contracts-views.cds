namespace opal.esourcing;

using {opal.esourcing as db} from '../../schema';

view ContractsOverview as
    select from db.Contracts {
        ID,
        createdAt,
        createdBy,
        modifiedAt,
        modifiedBy,
        status.code                     as status,
        status.description              as statusDescription,
        contractName,
        contractHierarchy.code          as contractHierarchy,
        contractHierarchy.description   as contractHierarchyDescription,
        contractType.code               as contractType,
        contractType.description        as contractTypeDescription,
        contractSize.code               as contractSize,
        contractSize.description        as contractSizeDescription,
        contractValue,
        procurementCategory.code        as procurementCategory,
        procurementCategory.description as procurementCategoryDescription,
        vendor.name                     as vendorName     : db.VendorName @title: 'Vendor Name',
        vendor.ID                       as vendorID,
        sites,
        regions,
        businessUnits,
        effectiveDate,
        expirationDate,
        contractTerm,
        case
            when
                status.code = 'LEGALREVIEW'
            then
                'SourcingLegalTeam'
            when
                status.code = 'PENDINGAPPROVAL'
            then
                'SourcingManager'
            else
                'SourcingTeam'
        end                             as assignedToTeam : String,
    }
    order by
        createdAt desc;
