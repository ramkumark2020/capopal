namespace opal.esourcing;


using {opal.esourcing as db} from '../../schema';


view QuestionnaireView as
    select from db.QuestionnaireResults as res
    left outer join db.QuestionnaireQuestions as ques
        on res.questionId = ques.questionId
    {
        key ID,
            res.templateId,
            ques.questionId,
            ques.department.departmentName,
            ques.formattedText,
            concat(
                concat(
                    ques.questionTextNumber, ''
                ), ques.questionText
            )                 as questionDesc : String(1000),
            ques.displayOrder as deptDisplayOrder,
            ques.certificateType,
            ques.fieldType,
            ques.displayOrder as questionDisplayOrder,
            ques.isMandatory,
            ques.isCommentable,
            ques.visibleCondition,
            ques.visibleOnQuestion,
            ques.isVisible,
            res.comments,
            res.inputValue,
            res.textAreaValue,
            res.responseOptionValue,
            res.multiSelectValues,
            res.attachment,
            res.certificate

    }
    order by
        ques.department.displayOrder,
        ques.displayOrder;
