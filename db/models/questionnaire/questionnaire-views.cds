namespace opal.esourcing;


using {opal.esourcing as db} from '../../schema';


view QuestionnaireView as
    select from db.QuestionnaireResults as res
    left outer join db.QuestionnaireQuestions as ques
        on res.templateId = ques.template.ID
    left outer join db.QuestionnaireSections as sect
        on sect.sectionId = ques.sectionId
    left outer join db.QuestionnaireDepartments as dept
        on dept.departmentId = sect.departmentId
    left outer join db.QuestionnaireAnswers as ans
        on  res.ID          = ans.questionnaireResults.ID
        and ques.questionId = ans.questionId
    left outer join db.CertificateTypeVH as certType
        on ques.certificateType = certType.code

    distinct {
        key res.ID               as resultsId              : UUID,
            res.templateId,
        key ques.questionId,
            dept.displayOrder    as departmentDisplayOrder : Integer,
            dept.departmentId,
            dept.departmentName,
            sect.sectionName,
            sect.displayOrder    as sectionDisplayOrder    : Integer,
            ques.formattedText,
            concat(
                concat(
                    ques.questionTextNumber, ' '
                ), ques.questionText
            )                    as questionDesc           : String(1000),
            ques.certificateType,
            certType.description as certificateTypeDesc    : String(100),
            ques.fieldType,
            ques.displayOrder    as displayOrder           : Integer,
            ques.isMandatory,
            ques.isCommentable,
            ques.visibleCondition,
            ques.visibleOnQuestion,
            ques.isVisible,
            ques.referenceDocument,
            ans.ID               as answerId               : UUID,
            ans.comments,
            ans.inputValue,
            ans.textAreaValue,
            ans.booleanValue,
            ans.responseOptionValue


    }
    group by
        res.ID,
        res.templateId,
        ques.questionId,
        dept.displayOrder,
        dept.departmentId,
        dept.departmentName,
        sect.sectionName,
        sect.displayOrder,
        ques.formattedText,
        ques.questionTextNumber,
        ques.questionText,
        ques.certificateType,
        certType.description,
        ques.fieldType,
        ques.displayOrder,
        ques.isMandatory,
        ques.isCommentable,
        ques.visibleCondition,
        ques.visibleOnQuestion,
        ques.isVisible,
        ques.referenceDocument,
        ans.ID,
        ans.comments,
        ans.inputValue,
        ans.textAreaValue,
        ans.booleanValue,
        ans.responseOptionValue
    order by
        ques.displayOrder asc;

view QuestionnaireCommentsView as
    select from db.QuestionnaireComments as comments distinct {
        *,
        comments.department.departmentName,
        concat(
            concat(
                comments.user.firstName, ' '
            ), comments.user.lastName
        ) as fullName : String
    }
