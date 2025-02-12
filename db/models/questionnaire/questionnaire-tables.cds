namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity QuestionnaireTemplates : cuid {
    templateName : db.QuestionnaireTemplateName;
    version      : String;
    isActive     : Boolean;
}

entity QuestionnaireDepartments {
    key departmentId       : db.DepartmentId;
        departmentName     : String(100);
        isActualDepartment : Boolean default false;
        displayOrder       : Integer;
        template           : Association to QuestionnaireTemplates;
        questions          : Composition[1, * ] of QuestionnaireQuestions
                                 on questions.departmentId = departmentId;
}

entity QuestionnaireQuestions {
    key departmentId       : db.DepartmentId;
    key questionId         : db.QuestionId;
        questionTextNumber : String(100);
        questionText       : String(1000);
        displayOrder       : Integer;
        formattedText      : String(1000);
        fieldType          : db.QuestionnaireFieldType;
        certificateType    : String(100);
        visibleOnQuestion  : db.QuestionId;
        visibleCondition   : String(100);
        isVisible          : Boolean default false;
        isMandatory        : Boolean default false;
        isCommentable      : Boolean default false;
        template           : Association to QuestionnaireTemplates;
        department         : Association to QuestionnaireDepartments;
}

entity QuestionnaireResults : cuid, managed {
    vendor               : Association to one db.Vendors;
    templateId           : UUID;
    questionnaireAnswers : Composition[1, * ] of QuestionnaireAnswers
                               on questionnaireAnswers.questionnaireResults = $self;
}

entity QuestionnaireAnswers : cuid, managed {
    questionnaireResults : Association to one QuestionnaireResults;
    questionId           : db.QuestionId;
    comments             : String(1000);
    inputValue           : String(255);
    textAreaValue        : String(1000);
    responseOptionValue  : db.ResponseOption;
    multiSelectValues    : Association to many QuestionnaireMultiSelectField
                               on multiSelectValues.parent = $self;
    certificate          : Association to one db.Attachments
                               on certificate.parentId = ID;
    attachment           : Association to one db.Attachments
                               on attachment.parentId = ID;
}

entity QuestionnaireMultiSelectField : cuid {
    key code        : db.Code;
        description : db.Description;
        parent      : Association to one QuestionnaireAnswers;
}

entity QuestionnaireFieldVH {
    key questionId   : db.QuestionId;
    key code         : String;
        description  : String;
        displayOrder : Integer;
}


/**
 * Dummy entity for QuestionnaireTemplate
 * Excel file upload
 */
@cds.persistence.skip
entity QuestionnaireMasterData {
    key id      : String(10);
        dummy   : String;

        @Core.MediaType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        content : LargeBinary;
}
