namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity Vendors : cuid {
    name      : db.VendorName;   
    country : String(100);
    abnNumber : String (20);
    address : String(100);
    city : String(50);
    state : String (50);
    postalCode : String (10);
    erpAddress : String(100);
    erpCity : String(50);
    erpState : String (50);
    erpPostalCode : String (10);
    phoneNumber : db.PhoneNumber;
    fax : String(20);
    procurementCategory : Composition[1,*] of ProcurementCategory 
                          on procurementCategory.parent = $self;
    businessUnit : String(100);
    businessUnitManager : db.UserName;
    region : db.Region;
    sites : String (100); 
    materialGroup : String (100);
    preferredSupplier : db.PreferredSupplierTier;
    environmentRating : db.Rating;
    laborHumanRightsRating :  db.Rating;
    ethicsRating :  db.Rating;
    sustainableProcurementRating :  db.Rating;
    overallRating :  db.Rating;
    strategicSourcingManager : Composition[1,1] of db.Users 
                               on strategicSourcingManager.parentId = ID
                               and strategicSourcingManager.userType = 'Sourcing Manager';
    estAnnualSupplierSpend : String(100);
    financialRating : String(100); 
    secondarySapNumber : String (100);    
    sapVendorID : String (50);
    preQualificationStatus : db.PrequalificationStatus default 'Not Invited';
    @cds.autoexpose contacts : Composition[1,*] of VendorContacts 
                    on contacts.vendor = $self ;        
    @cds.autoexpose contracts : Composition[1,*] of  db.Contracts
                    on contracts.vendor = $self;
    @cds.autoexpose certificates : Composition[1,*] of VendorCertificates
                    on certificates.vendor = $self;
    @cds.autoexpose questionnaire : Composition[1,*] of VendorQuestionnaire
                    on questionnaire.vendor = $self;
    @cascade
    users : Composition[1,*] of db.Users
            on users.parentId = ID 
            and users.userType = 'Vendor Users';
    @cascade
    additionalDocuments : Association to many db.Attachments
                    on additionalDocuments.parentId  = ID;
}

entity ProcurementCategory {
    key code : db.Code;
    key parent : Association to one Vendors;
    description : db.Description;
   
}


@assert.unique: {email: [email]}
entity VendorContacts : cuid {
    vendor : Association to Vendors;
    contactType : String(100);    
    fullName : db.UserName;
    title : String (20);
    email : db.Email;
    phoneNumber : db.PhoneNumber;
}

entity VendorQuestionnaire : cuid {
    vendor : Association to Vendors;
    questionnaireName : db.QuestionnaireName;    
    questionnaireVersion : db.QuestionnaireVersion;
    effectiveDate : Date;
    expirationDate : Date;   
    status : db.PrequalificationStatus;
}
    

entity VendorCertificates : cuid {
    vendor : Association to Vendors;
    status : db.CertificationStatus;  
    type : db.CertificationType; 
    effectiveDate : Date;
    expiryDate : Date;
    issuer : String (100);
    certificateYear : Integer;
    certificateNumber : Integer;
    location : String(100);
    description : String(300);
    @cascade
    attachments : Association to many db.Attachments
                    on ID = attachments.parentId  ;
}   
