namespace opal.esourcing;


using {opal.esourcing as db} from '../../schema';


view QuestionnaireView as
    select from db.QuestionnaireResults as res
    left outer join db.QuestionnaireAnswers as ans
        on res.ID = ans.questionnaireResults.ID
    left outer join db.QuestionnaireQuestions as ques
        on ans.questionId = ques.questionId
    left outer join db.QuestionnaireDepartments as dept
        on dept.departmentId = ques.departmentId
    {
        key res.ID            as resultsId    : UUID,
            ans.ID,
            res.templateId,
            ques.questionId,
            dept.departmentName,
            ques.formattedText,
            concat(
                concat(
                    ques.questionTextNumber, ' '
                ), ques.questionText
            )                 as questionDesc : String(1000),
            ques.certificateType,
            ques.fieldType,
            ques.displayOrder as displayOrder : Integer,
            ques.isMandatory,
            ques.isCommentable,
            ques.visibleCondition,
            ques.visibleOnQuestion,
            ques.isVisible,
            ans.comments,
            ans.inputValue,
            ans.textAreaValue,
            ans.responseOptionValue,
            ans.multiSelectValues,
            ans.attachment,
            ans.certificate

    }
    order by
        ques.displayOrder asc;
