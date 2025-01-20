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
    address : String(300);
    phoneNumber : db.PhoneNumber;
    fax : String(20);
    procurementCategory : String(100);
    businessUnit : String(100);
    businessUnitManager : db.UserName;
    region : db.Region;
    sites : String (100);
    materialGroup : String (100);
    preferredSupplier : db.PreferredSupplierTier;
    strategicSourcingManager : Association to one db.Users;
    estAnnualSupplierSpend : String(100);
    financialRating : String(100);
    secondarySapNumber : String (100);
    @cds.autoexpose contacts : Composition[1,*] of VendorContacts 
                    on contacts.vendor = $self;        
    @cds.autoexpose contracts : Composition[1,*] of  db.Contracts
                    on contracts.vendor = $self;
    @cds.autoexpose certificates : Composition[1,*] of VendorCertificates
                    on certificates.vendor = $self;
    @cds.autoexpose questionnaire : Composition[1,*] of VendorQuestionnaire
                    on questionnaire.vendor = $self;
    @cascade
    users : Association to db.Users;
    @cascade
    additionalDocuments : Association to many db.Attachments
                    on ID = additionalDocuments.parentId  ;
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


@assert.unique: {email: [email]}
entity VendorUsers : cuid {
    vendor : Association to Vendors;
    role : String(100);    
    firstName : db.FirstName;
    lastName : db.LastName;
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

