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
        key template.ID,
            template.templateName,
            department.departmentName,
            department.departmentId,
            section.sectionId,
            section.sectionName,
        key question.questionId,
            question.questionText,
    }
    where
        template.isActive = true
    group by
        template.ID,
        template.templateName,
        department.departmentName,
        department.departmentId,
        section.sectionId,
        section.sectionName,
        question.questionId,
        question.questionText,
        question.displayOrder
    order by
        question.displayOrder asc;
