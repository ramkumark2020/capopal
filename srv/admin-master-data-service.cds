using {opal.esourcing as db} from '../db/schema.cds';

@(requires: ['SourcingVendorManager'])
@(path: 'master-data-service')
service ManageMasterDataService {

    @(Capabilities: {
        InsertRestrictions.Insertable: false,
        UpdateRestrictions.Updatable : false,
        DeleteRestrictions.Deletable : false
    })
    entity MasterData               as projection on db.MasterData;

    /**
    * Master Data - File Upload
    */

    @cds.persistence.skip
    entity MasterDataUpload         as projection on db.MasterDataUpload; //Dummy entity for file upload

    @cds.persistence.skip
    entity QuestionnaireMasterData  as projection on db.QuestionnaireMasterData; //Dummy entity for file upload

    entity QuestionnaireTemplates   as projection on db.QuestionnaireTemplates;
    entity QuestionnaireDepartments as projection on db.QuestionnaireDepartments;
    entity QuestionnaireSections    as projection on db.QuestionnaireSections;
    entity QuestionnaireFieldVH     as projection on db.QuestionnaireFieldVH;
    entity QuestionnaireQuestions   as projection on db.QuestionnaireQuestions;


}

annotate ManageMasterDataService.MasterData with @UI: {
    SelectionFields           : [
        category,
        code,
        active
    ],
    SelectionVariant          : {
        $Type     : 'UI.SelectionVariantType',
        Parameters: [{
            $Type        : 'UI.Parameter',
            PropertyName : active,
            PropertyValue: true
        }],

    },
    PresentationVariant       : {
        $Type         : 'UI.PresentationVariantType',
        MaxItems      : 1000,
        Visualizations: ['@UI.LineItem'],
        GroupBy       : [category],
        SortOrder     : [
            {
                $Type   : 'Common.SortOrderType',
                Property: category,
            },
            {
                $Type   : 'Common.SortOrderType',
                Property: code,
            },
        ],
    },
    FieldGroup #GeneratedGroup: {
        $Type: 'UI.FieldGroupType',
        Data : [
            {
                $Type: 'UI.DataField',
                Value: category,
            },
            {
                $Type                : 'UI.DataField',
                Value                : categoryDescription,
                ![@HTML5.CssDefaults]: {width: '100%'},
            },
            {
                $Type: 'UI.DataField',
                Value: code,
            },
            {
                $Type                : 'UI.DataField',
                Value                : description,
                ![@HTML5.CssDefaults]: {width: '100%'}
            },
            {
                $Type: 'UI.DataField',
                Value: parent_code,
            },
            {
                $Type: 'UI.DataField',
                Value: parent_category,
            },
            {
                $Type: 'UI.DataField',
                Value: active,
            }
        ],
    },
    Facets                    : [{
        $Type : 'UI.ReferenceFacet',
        ID    : 'GeneratedFacet1',
        Label : 'Data Set Details',
        Target: '@UI.FieldGroup#GeneratedGroup',
    }],
    LineItem                  : [
        {
            $Type                  : 'UI.DataField',
            Value                  : category,
            ![@Common.FieldControl]: #Mandatory,
        },
        {
            $Type                  : 'UI.DataField',
            Value                  : categoryDescription,
            ![@Common.FieldControl]: #Mandatory,
            ![@HTML5.CssDefaults]  : {width: '100%'}

        },
        {
            $Type                  : 'UI.DataField',
            Value                  : code,
            ![@Common.FieldControl]: #Mandatory,
        },
        {
            $Type                  : 'UI.DataField',
            Value                  : description,
            ![@Common.FieldControl]: #Mandatory,
            ![@HTML5.CssDefaults]  : {width: '100%'}
        },
        {
            $Type: 'UI.DataField',
            Label: 'Parent Code',
            Value: parent_code,
        },
        {
            $Type: 'UI.DataField',
            Label: 'Parent Category',
            Value: parent_category,
        },
        {
            $Type                  : 'UI.DataField',
            Value                  : active,
            ![@Common.FieldControl]: #Mandatory,
        }
    ]
};
