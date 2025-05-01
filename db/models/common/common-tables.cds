namespace opal.esourcing;

using {
    cuid,
    managed
} from '@sap/cds/common';


entity Attachments : cuid, managed {
    dmsID           : String(50);

    @Core.MediaType                  : mediaType
    @Core.ContentDisposition.Filename: fileName
    @Core.Computed                   : false
    virtual content : LargeBinary @stream;

    @Core.IsMediaType                : true
    mediaType       : String;
    fileName        : String;
    fileSize        : Integer;
    parentId        : UUID;
}
