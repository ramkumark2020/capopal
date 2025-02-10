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
    key departmentId       : String;
        departmentName     : String;
        isActualDepartment : Boolean default false;
        displayOrder       : Integer;
        template           : Association to QuestionnaireTemplates;
        sections           : Composition[1, * ] of QuestionnaireSections
                                 on sections.department = $self;
}

entity QuestionnaireSections {
    key sectionId    : String;
        sectionName  : String;
        displayOrder : Integer;
        department   : Association to QuestionnaireDepartments;
        questions    : Composition[1, * ] of QuestionnaireQuestions
                           on questions.section = $self;
}

entity QuestionnaireQuestions {
    key questionId        : String;
        questionText      : String;
        displayOrder      : Integer;
        formattedText     : String;
        fieldType         : db.QuestionnaireFieldType;
        certificateType   : String;
        visibleOnQuestion : String;
        visibleCondition  : String;
        isMandatory       : Boolean default true;
        section           : Association to QuestionnaireSections;
}


entity QuestionnaireMasterData {
    key code        : String;
        description : String;
        question    : Association to one QuestionnaireQuestions;
}
