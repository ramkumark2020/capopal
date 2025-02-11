namespace opal.esourcing;

type DepartmentId           : String(100);
type SectionId              : String(100);
type QuestionId             : String(100);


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
