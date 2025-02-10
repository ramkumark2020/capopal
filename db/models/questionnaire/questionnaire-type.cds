namespace opal.esourcing;


@assert.range
type QuestionnaireFieldType : String enum {
    ![Attachment]  = 'Attachment';
    ![Input]       = 'Input';
    ![Certificate] = 'Certificate';
    ![Title]       = 'Title';
    ![Eligibility] = 'Eligibility';
    ![MultiSelect] = 'MultiSelect';
    ![TextArea]    = 'TextArea';
}
