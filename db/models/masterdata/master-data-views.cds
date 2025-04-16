namespace opal.esourcing;

using {opal.esourcing as db} from '../../schema';

@readonly
view QuestionnaireTypeVH as
    select from db.QuestionnaireTemplates distinct {
        key ID           as code,
            templateName as description : db.QuestionnaireTemplateName,
            version
    }
    where
        isActive = true;

@readonly
view DepartmentsVH as
    select from db.QuestionnaireDepartments distinct {
        key departmentId   as code,
            departmentName as description
    }
    where
        isActualDepartment = true;


@readonly
view BusinessUnitManagerVH as
    select from db.Vendors distinct {
        key businessUnitManager as name : db.DisplayName,
    }

@readonly
view ProcurementCategoryVH as
    select from db.MasterData {
        key code,
            description,
            category,
            parent,
            sortOrder
    }
    where
            active   = true
        and category = 'PC';

@readonly
view PortfolioCategoryVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'PORTFOLIOCAT';

view PortfolioManagerVH as
    select from db.MasterData {
        key code,
            description,
    }
    where
            active   = true
        and category = '';


@readonly
view BusinessUnitVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'BU';

@readonly
view RegionVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'REG';

@readonly
view PrequalificationStatusVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'PQS';

@readonly
view PreferredSupplierVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'PS';

@readonly
view FinancialRatingVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'FR';

@readonly
view EstAnnualSupplierSpendVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'EASS';

@readonly
view CertificateTypeVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'CERT';

@readonly
view ContactTypeVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'CONT';


@readonly
view EmployeeRoleVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'EMP';

@readonly
view ContractTypeVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'CONTRACTTYPE';

@readonly
view ContractHierarchyVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'CONTRACTHIERARCHY';

@readonly
view ContractStatusVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'CONTRACTSTATUS';

@readonly
view ContractSizeVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'CONTRACTSIZE';

@readonly
view PriceReviewFrequencyVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'PRF';

@readonly
view PartiesVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'PARTIES';

@readonly
view RebateReviewFrequencyVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'RRF';

@readonly
view CertificationStatusVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'CERTIFICATESTATUS';

@readonly
view DeparmentStatusVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'DEPARTMENTSTATUS';

@readonly
view CountriesVH as
    select from db.MasterData {
        key code,
            description,
            sortOrder
    }
    where
            active   = true
        and category = 'COUNTRIES';

@readonly
view StatesVH as
    select from db.MasterData {
        key code,
            description,
            category,
            parent,
            sortOrder
    }
    where
            active   = true
        and category = 'STATES';

@readonly
view ContractDocTypesVH as
    select from db.MasterData {
        key code,
            description,
            category,
            sortOrder
    }
    where
            active   = true
        and category = 'CONTRACTDOC';
