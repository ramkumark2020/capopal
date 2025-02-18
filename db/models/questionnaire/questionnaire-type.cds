namespace opal.esourcing;

type QuestionnaireId        : String(100);

@assert.range
type QuestionnaireFieldType : String enum {
    ![Attachment]     = 'Attachment';
    ![Input]          = 'Input';
    ![Certificate]    = 'Certificate';
    ![Title]          = 'Title';
    ![ResponseOption] = 'ResponseOption';
    ![MultiSelect]    = 'MultiSelect';
    ![TextArea]       = 'TextArea';
}


@assert.range
type ResponseOption         : String enum {
    ![Yes]            = 'Yes';
    ![No]             = 'No';
    ![NA]             = 'N/A';
}

type deaprtmentStatus {
    departmentId : QuestionnaireId;
    status       : String(100);
}
