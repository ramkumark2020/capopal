namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

using {opal.esourcing as db} from '../../schema';

entity QuestionnaireTemplates : cuid {
    templateName : String(100);
    version      : String;
    isActive     : Boolean;
}

entity QuestionnaireDepartments {
    key departmentId       : db.DepartmentId;
        departmentName     : String(100);
        isActualDepartment : Boolean default false;
        displayOrder       : Integer;
        template           : Association to QuestionnaireTemplates;
        sections           : Composition[1, * ] of QuestionnaireSections
                                 on sections.department = $self;
}

entity QuestionnaireSections {
    key sectionId    : db.SectionId;
    key departmentId : db.DepartmentId;
        sectionName  : String(255);
        displayOrder : Integer;
        template     : Association to QuestionnaireTemplates;
        department   : Association to QuestionnaireDepartments;
        questions    : Composition[1, * ] of QuestionnaireQuestions
                           on questions.section = $self;
}

entity QuestionnaireQuestions {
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
        section            : Association to QuestionnaireSections;
}

entity QuestionnaireResults : cuid, managed {
    template            : Association to one QuestionnaireTemplates;
    departmentId        : db.DepartmentId;
    sectionId           : db.SectionId;
    questionId          : db.QuestionId;
    department          : Association to QuestionnaireDepartments
                              on  template.ID             = department.template.ID
                              and department.departmentId = departmentId;
    section             : Association to QuestionnaireSections
                              on  template.ID          = section.template.ID
                              and section.sectionId    = sectionId
                              and section.departmentId = departmentId;
    question            : Association to QuestionnaireQuestions
                              on  template.ID                = question.template.ID
                              and question.section.sectionId = sectionId
                              and question.questionId        = questionId;
    comments            : String(1000);
    inputValue          : String(255);
    textAreaValue       : String(1000);
    responseOptionValue : db.ResponseOption;
    multiSelectValues   : Association to many QuestionnaireMultiSelectField
                              on multiSelectValues.parent = $self;
    certificate         : Association to one db.Attachments
                              on certificate.parentId = ID;
    attachment          : Association to one db.Attachments
                              on attachment.parentId = ID;


}

entity QuestionnaireMultiSelectField : cuid {
    key code        : db.Code;
        description : db.Description;
        parent      : Association to one QuestionnaireResults;
}

entity QuestionnaireMasterData {
    key code        : String;
        description : String;
        question    : Association to one QuestionnaireQuestions;
}
