@(path: 'support')
@(requires: ['authenticated-user'])
service SupportService {

    @cds.persistence.skip
    @readonly
    entity QuestionnaireReferenceDocuments {
        key documentType : String;

            @Core.MediaType  : mediaType
            content      : LargeBinary;

            @Core.IsMediaType: true
            mediaType    : String;
            fileName     : String;
    }
}
