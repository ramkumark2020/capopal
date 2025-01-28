namespace opal.esourcing;

using {cuid, managed} from '@sap/cds/common';
using {opal.esourcing as db} from '../../schema';

entity Users : cuid {
    role : String (100);
    email : db.Email;
    firstName : db.FirstName;
    lastName : db.LastName;
    title : db.Title;   
    phoneNumber : db.PhoneNumber;
    parentId : UUID;
    userType : db.UserType;
}


entity Attachments : cuid, managed {
    @Core.MediaType                  : mediaType
    @Core.ContentDisposition.Filename: fileName
    @Core.Computed                   : false
    content         : LargeBinary @stream;

    @Core.IsMediaType                : true
    mediaType       : String;
    fileName        : String;   
    parentId : UUID;
}
