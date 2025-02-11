namespace opal.esourcing;


using {opal.esourcing as db} from '../../schema';


view QuestionnaireView as
    select from db.QuestionnaireResults as qr {
        ID,
        qr.template.ID                as templateId,
        qr.department.departmentId    as departmentId,
        qr.department.departmentName  as departmentName,
        qr.section.sectionId          as sectionId,
        qr.section.sectionName        as sectionName,
        qr.question.questionId        as questionId,
        concat(
            concat(
                qr.question.questionTextNumber, ' '
            ), qr.question.questionText
        )                             as questionDesc : String,
        qr.question.certificateType   as certificateType,
        qr.question.fieldType         as fieldType,
        qr.question.displayOrder      as displayOrder,
        qr.question.isMandatory       as isMandatory,
        qr.question.isCommentable     as isCommentable,
        qr.question.formattedText     as formattedText,
        qr.question.visibleCondition  as visibleCondition,
        qr.question.visibleOnQuestion as visibleOnQuestion,
        qr.question.isVisible         as isVisible,
        qr.comments,
        qr.inputValue,
        qr.textAreaValue,
        qr.multiSelectValues,
        qr.certificate,
    }
    order by
        qr.question.questionTextNumber asc;
