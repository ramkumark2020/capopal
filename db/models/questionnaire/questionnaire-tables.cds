namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

entity QuestionnaireTemplates : cuid {
    templateName : String(100);
    version      : String;
}

entity QuestionnaireDepartments {
    key DepartmentID   : Integer;
        DepartmentName : String;
        template       : Association to QuestionnaireTemplates;
        sections       : Composition of many QuestionnaireSections
                             on sections.Department = $self;
}

entity QuestionnaireSections {
    key SectionID   : Integer;
        SectionName : String;
        Department  : Association to QuestionnaireDepartments;
        questions   : Composition of many QuestionnaireQuestions
                          on questions.section = $self;
}

entity QuestionnaireQuestions {
    key QuestionID   : Integer;
        QuestionText : String;
        QuestionType : String;
        section      : Association to QuestionnaireSections;
}
