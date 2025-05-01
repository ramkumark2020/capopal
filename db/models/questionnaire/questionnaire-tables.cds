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
    key departmentId       : db.QuestionnaireId;
        departmentName     : String(100);
        isActualDepartment : Boolean default false;
        displayOrder       : Integer;
    key template           : Association to QuestionnaireTemplates;
        sections           : Composition[1, * ] of QuestionnaireSections
                                 on sections.departmentId = departmentId;
}

entity QuestionnaireSections {
    key departmentId : db.QuestionnaireId;
    key sectionId    : db.QuestionnaireId;
        sectionName  : String(100);
        displayOrder : Integer;
    key template     : Association to QuestionnaireTemplates;
        questions    : Composition[1, * ] of QuestionnaireQuestions
                           on questions.sectionId = sectionId;
}

entity QuestionnaireQuestions {
    key sectionId          : db.QuestionnaireId;
    key questionId         : db.QuestionnaireId;
        questionTextNumber : String(100);
        questionText       : String(1000);
        displayOrder       : Integer;
        formattedText      : String(1000);
        fieldType          : db.QuestionnaireFieldType;
        certificateType    : String(100);
        visibleOnQuestion  : db.QuestionnaireId;
        visibleCondition   : String(100);
        referenceDocument  : String(255);
        isVisible          : Boolean default false;
        isMandatory        : Boolean default false;
        isCommentable      : Boolean default false;
    key template           : Association to QuestionnaireTemplates;
}


@readonly
entity ScoringTemplate {
    key departmentId             : db.QuestionnaireId;
    key scoringQuestionId        : db.QuestionnaireId;
        scoringQuestionDesc      : String(1000);
        scoringMinRange          : Int16;
        scoringMaxRange          : Int16;
        scoringQuestionFieldType : String;
        displayOrder             : Int16;
}


entity QuestionnaireResults : cuid, managed {
    vendorQuestionnaire  : Association to one db.VendorQuestionnaire;
    templateId           : UUID;
    isSubmittedAlready   : Boolean default false;
    questionnaireAnswers : Composition[1, * ] of QuestionnaireAnswers
                               on questionnaireAnswers.questionnaireResults = $self;
    departmentStatus     : Composition[1, * ] of QuestionnaireDepartmentStatus
                               on departmentStatus.questionnaireResults = $self;
    departmentScores     : Composition[1, * ] of QuestionnaireDepartmentScores
                               on departmentScores.questionnaireResults = $self;
    comments             : Composition[1, * ] of QuestionnaireComments
                               on comments.questionnaireResults = $self;
}

entity QuestionnaireDepartmentStatus : cuid, managed {
    key departmentId         : db.QuestionnaireId;
        status               : db.PrequalificationStatus;
        questionnaireResults : Association to one QuestionnaireResults;
}

entity QuestionnaireAnswers : cuid, managed {
    questionnaireResults : Association to one QuestionnaireResults;
    departmentId         : db.QuestionnaireId not null;
    questionId           : db.QuestionnaireId;
    comments             : String(1000);
    inputValue           : String(255);
    textAreaValue        : String(1000);
    booleanValue         : Boolean;
    isSubmit             : Boolean;
    isSubmitAll          : Boolean;
    responseOptionValue  : db.ResponseOption;
    multiSelectValues    : Composition[1, * ] of QuestionnaireMultiSelectField
                               on multiSelectValues.parent = $self;
    certificate          : Composition[1, 1] of db.Certificates
                               on certificate.parentId = $self;
    attachment           : Association to one db.Attachments
                               on attachment.parentId = ID;
}

entity QuestionnaireDepartmentScores : cuid, managed {
    questionnaireResults : Association to one QuestionnaireResults;
    departmentId         : db.QuestionnaireId;
    totalScore           : Int16;
    departmentName       : Association to one db.QuestionnaireDepartments
                               on departmentName.departmentId = departmentId;

    scoringValues        : Composition[1, * ] of QuestionnaireScores
                               on scoringValues.department = $self;
    comments             : db.Comment;

    @cascade
    attachments          : Association to many db.Attachments
                               on ID = attachments.parentId;
}

entity QuestionnaireScores : cuid, managed {
    department        : Association to one QuestionnaireDepartmentScores;
    scoringQuestionId : db.QuestionnaireId;
    scoringQuestion   : Association to one db.ScoringTemplate
                            on scoringQuestion.scoringQuestionId = scoringQuestionId;
    scoringValue      : Int16;
}

entity QuestionnaireMultiSelectField : cuid {
    key code        : db.Code;
        description : db.Description;
        parent      : Association to one QuestionnaireAnswers;
}

entity QuestionnaireFieldVH {
    key questionId   : db.QuestionnaireId;
    key code         : String;
        description  : String;
        displayOrder : Integer;
    key template     : Association to QuestionnaireTemplates;
}

entity QuestionnaireComments : cuid, managed {
    questionnaireResults : Association to one QuestionnaireResults;
    comment              : db.Comment;
    departmentId         : db.QuestionnaireId;
    user                 : Association to one db.BTPIASUsers
                               on user.email = createdBy;
    department           : Association to one db.QuestionnaireDepartments
                               on department.departmentId = departmentId;
}

/**
 * Dummy entity for Master Data
 * Excel file upload
 */
@cds.persistence.skip
entity MasterDataUpload {
    key id      : String(10);
        dummy   : String;

        @Core.MediaType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        content : LargeBinary;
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


@cds.persistence.skip
@readonly
entity QuestionnaireHeader {
    key resultsId           : UUID;
        questionnaireStatus : db.PrequalificationStatus;
        lastUpdated         : DateTime;
        vendorName          : db.VendorName;
        vendorId            : UUID;
        questionnaireType   : db.QuestionnaireTemplateName;
        departments         : array of db.departmentStatus;
        isSubmitAllVisible  : Boolean default true;
}


entity Certificates : cuid {
    vendor            : Association to one db.Vendors;
    parentId          : Association to one db.QuestionnaireAnswers;
    status            : db.CertificationStatus default 'Active';
    type              : db.CertificationType;
    effectiveDate     : Date;
    expiryDate        : Date;
    issuer            : String(100);
    certificateYear   : Integer;
    certificateNumber : String(100);
    location          : String(100);
    description       : db.Comment;
    certificateType   : Association to one db.CertificateTypeVH
                            on certificateType.code = type;

    @cascade
    attachment        : Association to one db.Attachments
                            on ID = attachment.parentId;
}
