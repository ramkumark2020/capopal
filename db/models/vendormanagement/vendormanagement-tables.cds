namespace opal.esourcing;

using {
    cuid,
    managed

} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Vendors : cuid, managed {
    aribaContractID                : String;
    name                           : db.VendorName;
    country                        : String(100);
    abnNumber                      : String(20);
    dunsNumber                     : String(9);
    address                        : String(100);
    city                           : String(50);
    state                          : String(50);
    postalCode                     : String(10);
    erpAddress                     : String(100);
    erpCity                        : String(50);
    erpState                       : String(50);
    erpPostalCode                  : String(10);
    phoneNumber                    : db.PhoneNumber;
    fax                            : String(20);
    procurementCategories          : Composition[1, * ] of ProcurementCategory
                                         on procurementCategories.parent = $self;
    portfolioCategories            : Composition[1, * ] of PortfolioCategory
                                         on portfolioCategories.parent = $self;
    businessUnits                  : Composition[1, * ] of BusinessUnit
                                         on businessUnits.parent = $self;
    businessUnitManager            : db.DisplayName;
    regions                        : Composition[1, * ] of Region
                                         on regions.parent = $self;
    sites                          : Composition[1, * ] of Sites
                                         on sites.parent = $self;
    materialGroup                  : String(100);
    preferredSupplier              : db.PreferredSupplierTier;
    environmentRating              : db.Rating;
    laborHumanRightsRating         : db.Rating;
    ethicsRating                   : db.Rating;
    sustainableProcurementRating   : db.Rating;
    overallRating                  : db.Rating;
    strategicSourcingManagers      : Composition[1, * ] of db.UsersList
                                         on  strategicSourcingManagers.vendor = $self
                                         and strategicSourcingManagers.type   = 'Sourcing Manager';
    estAnnualSupplierSpend         : db.DollarValue;
    financialRating                : String(100);
    sapVendorID                    : db.VendorID;
    otherSAPVendors                : Composition[1, * ] of SecondarySapNumber
                                         on otherSAPVendors.parent = $self;
    preQualificationStatus         : db.PrequalificationStatus default 'Not Invited';
    isActive                       : Boolean default true;
    isMigrated                     : Boolean default false;
    certificateStatus              : String default 'No Certificate';
    contractStatus                 : String default 'No Contract';
    @cds.autoexpose contacts       : Composition[1, * ] of VendorContacts
                                         on contacts.vendor = $self;
    @cds.autoexpose contracts      : Composition[1, * ] of db.Contracts
                                         on contracts.vendor = $self;

    @cds.autoexpose
    certificates                   : Composition[1, * ] of db.VendorCertificates
                                         on certificates.vendor = $self;
    @cds.autoexpose questionnaires : Composition[1, * ] of VendorQuestionnaire
                                         on questionnaires.vendor = $self;

    @cds.autoexpose
    users                          : Composition[1, * ] of db.UsersList
                                         on  users.vendor = $self
                                         and users.type   = 'Vendor Users';

    @cascade
    additionalDocuments            : Association to many db.Attachments
                                         on additionalDocuments.parentId = ID;
}

entity UsersList : cuid, managed {
    type        : db.UserType;
    email       : db.Email;
    firstName   : db.FirstName;
    lastName    : db.LastName;
    displayName : db.DisplayName;
    role        : String(100);
    vendor      : Association to one Vendors;
    isActive    : Boolean default true;
    isMigrated  : Boolean default false;
    user        : Association to one db.BTPIASUsers
                      on user.email = email;
}

aspect MultiSelect {
    key code   : db.Code;
    key parent : Association to one Vendors;
}

entity SecondarySapNumber {
    key sapVendorID : db.VendorID;
    key parent      : Association to one Vendors;
        vendorName  : db.VendorName;
}

entity ProcurementCategory : MultiSelect {
    description : Association to one db.ProcurementCategoryVH
                      on description.code = code;
}

entity PortfolioCategory : MultiSelect {
    description : Association to one db.PortfolioCategoryVH
                      on description.code = code;
}

entity BusinessUnit : MultiSelect {
    description : Association to one db.BusinessUnitVH
                      on description.code = code;
}

entity Region : MultiSelect {
    description : Association to one db.RegionVH
                      on description.code = code;
}

entity Sites : MultiSelect {
    description : String(255);
}

@assert.unique: {email: [email]}
entity VendorContacts : cuid, managed {
    vendor      : Association to Vendors;
    contactType : String(100);
    fullName    : db.UserName;
    title       : String(20);
    email       : db.Email;
    phoneNumber : db.PhoneNumber;
    isMigrated  : Boolean default false;
}

entity VendorQuestionnaire : cuid, managed {
    vendor               : Association to Vendors;
    effectiveDate        : Date;
    expirationDate       : Date;
    templateId           : UUID;
    templateName         : db.QuestionnaireTemplateName;
    version              : db.QuestionnaireVersion;
    status               : db.PrequalificationStatus;
    isMigrated           : Boolean default false;
    questionnaireResults : Association to one db.QuestionnaireResults
                               on questionnaireResults.vendorQuestionnaire = $self;
}
