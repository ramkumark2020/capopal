namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Vendors : cuid {
    name                           :      db.VendorName;
    country                        :      String(100);
    abnNumber                      :      String(20);
    address                        :      String(100);
    city                           :      String(50);
    state                          :      String(50);
    postalCode                     :      String(10);
    erpAddress                     :      String(100);
    erpCity                        :      String(50);
    erpState                       :      String(50);
    erpPostalCode                  :      String(10);
    phoneNumber                    :      db.PhoneNumber;
    fax                            :      String(20);
    procurementCategories          :      Composition[1, * ] of ProcurementCategory
                                              on procurementCategories.parent = $self;
    businessUnits                  :      Composition[1, * ] of BusinessUnit
                                              on businessUnits.parent = $self;
    businessUnitManager            :      db.DisplayName;
    regions                        :      Composition[1, * ] of Region
                                              on regions.parent = $self;
    sites                          :      Composition[1, * ] of Sites
                                              on sites.parent = $self;
    materialGroup                  :      String(100);
    preferredSupplier              :      db.PreferredSupplierTier;
    environmentRating              :      db.Rating;
    laborHumanRightsRating         :      db.Rating;
    ethicsRating                   :      db.Rating;
    sustainableProcurementRating   :      db.Rating;
    overallRating                  :      db.Rating;
    strategicSourcingManagers      :      Composition[1, * ] of db.Users
                                              on  strategicSourcingManagers.parentId = ID
                                              and strategicSourcingManagers.userType = 'Sourcing Manager';
    estAnnualSupplierSpend         :      String(100);
    financialRating                :      String(100);
    secondarySapNumber             : many db.VendorID;
    sapVendorID                    :      db.VendorID;
    preQualificationStatus         :      db.PrequalificationStatus default 'Not Invited';
    isActive                       :      Boolean default true;
    @cds.autoexpose contacts       :      Composition[1, * ] of VendorContacts
                                              on contacts.vendor = $self;
    @cds.autoexpose contracts      :      Composition[1, * ] of db.Contracts
                                              on contracts.vendor = $self;
    @cds.autoexpose certificates   :      Composition[1, * ] of VendorCertificates
                                              on certificates.vendor = $self;
    @cds.autoexpose questionnaires :      Composition[1, * ] of VendorQuestionnaire
                                              on questionnaires.vendor = $self;

    @cds.autoexpose
    users                          :      Composition[1, * ] of db.Users
                                              on  users.parentId = ID
                                              and users.userType = 'Vendor Users';

    @cascade
    additionalDocuments            :      Association to many db.Attachments
                                              on additionalDocuments.parentId = ID;
}

aspect MultiSelect {
    key code   : db.Code;
    key parent : Association to one Vendors;
}

entity SecondarySapNumber {
    key vendorID : db.VendorID;
}

entity ProcurementCategory : MultiSelect {
    description : Association to one db.ProcurementCategoryVH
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
entity VendorContacts : cuid {
    vendor      : Association to Vendors;
    contactType : String(100);
    fullName    : db.UserName;
    title       : String(20);
    email       : db.Email;
    phoneNumber : db.PhoneNumber;
}

entity VendorQuestionnaire : cuid {
    vendor               : Association to Vendors;
    effectiveDate        : Date;
    expirationDate       : Date;
    templateId           : UUID;
    templateName         : db.QuestionnaireTemplateName;
    status               : db.PrequalificationStatus;
    questionnaireResults : Association to many db.QuestionnaireResults
                               on questionnaireResults.vendorQuestionnaire = $self;
}


entity VendorCertificates : cuid {
    vendor            : Association to Vendors;
    status            : db.CertificationStatus;
    type              : db.CertificationType;
    effectiveDate     : Date;
    expiryDate        : Date;
    issuer            : String(100);
    certificateYear   : Integer;
    certificateNumber : Integer;
    location          : String(100);
    description       : String(300);

    @cascade
    attachments       : Association to many db.Attachments
                            on ID = attachments.parentId;
}
