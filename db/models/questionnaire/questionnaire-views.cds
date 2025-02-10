namespace opal.esourcing;


using {opal.esourcing as db} from '../../schema';


view QuestionnaireView as
    select from db.QuestionnaireTemplates as template
    left outer join db.QuestionnaireDepartments as department
        on template.ID = department.template.ID
    left outer join db.QuestionnaireSections as section
        on department.departmentId = section.department.departmentId
    left outer join db.QuestionnaireQuestions as question
        on section.sectionId = question.section.sectionId
    {
        template.ID,
        template.templateName,
        department.departmentName,
        department.departmentId,
        section.sectionId,
        section.sectionName,
        question.questionId,
        question.questionText,
        question.formattedText,
        question.certificateType,
        question.fieldType,
        question.isMandatory,
        question.visibleCondition,
        question.visibleOnQuestion

    }
    where
        template.isActive = true
    order by
        question.displayOrder asc;
