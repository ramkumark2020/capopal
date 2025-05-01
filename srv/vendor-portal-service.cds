using opal.esourcing as db from '../db/schema';


@(requires: [
  'SourcingVendorAdmin',
  'SourcingVendorUser'
])
@(path: 'vendor-portal')
service VendorPortalService {


  //************************************/
  //          Manageable Entities      */
  //************************************/
  @cds.redirection.target
  entity Vendors                       as
    projection on db.Vendors {
      *,
      questionnaires            : Composition[1, * ] of VendorQuestionnaire
                                    on questionnaires.vendor.ID = ID,
      strategicSourcingManagers : Composition[1, * ] of db.UsersList
                                    on  strategicSourcingManagers.vendor.ID = ID
                                    and strategicSourcingManagers.type      = 'Sourcing Manager',
      users                     : Composition[1, * ] of db.UsersList
                                    on  users.vendor.ID = ID
                                    and users.type      = 'Vendor Users'
                                  };


  entity Attachments                   as projection on db.Attachments;
  entity VendorQuestionnaire           as projection on db.VendorQuestionnaire;

  @(restrict: [
    {
      grant: ['*'],
      to   : ['SourcingVendorAdmin']
    },
    {
      grant: ['READ'],
      to   : ['SourcingVendorUser']
    }
  ])
  @cds.redirection.target
  entity UsersList                     as projection on db.UsersList;

  entity QuestionnaireAnswers          as projection on db.QuestionnaireAnswers;

  @(restrict: [
    {
      grant: ['*'],
      to   : ['SourcingVendorAdmin']
    },
    {
      grant: ['READ'],
      to   : ['SourcingVendorUser']
    }
  ])
  @cds.redirection.target
  entity Users                         as projection on db.BTPIASUsers;

  entity VendorCertificates            as
    projection on db.VendorCertificates {
      *,
      certificateType.description as typeDescription,
      attachment : Association to one db.Attachments
                     on attachment.parentId = ID

      };

  @cds.redirection.target
  entity Certificates                  as
    projection on db.Certificates {
      *,
      certificateType.description as typeDescription,
      attachment : Association to one db.Attachments
                     on attachment.parentId = ID

      };

  entity QuestionnaireResults          as projection on db.QuestionnaireResults;
  entity QuestionnaireDepartmentStatus as projection on db.QuestionnaireDepartmentStatus;
  entity QuestionnaireComments         as projection on db.QuestionnaireCommentsView;

  //************************************/
  //          Read Only Entities       */
  //************************************/

  @readonly
  entity QuestionnaireHeader           as projection on db.QuestionnaireHeader;

  @readonly
  entity ScoringTemplate               as projection on db.ScoringTemplate;


  @readonly
  entity QuestionnaireView             as
    projection on db.QuestionnaireView {
      *,
      attachment        : Association to one db.Attachments
                            on attachment.parentId = answerId,
      certificate       : Composition[1, 1] of db.Certificates
                            on certificate.parentId.ID = answerId,
      multiSelectValues : Composition[1, * ] of db.QuestionnaireMultiSelectField
                            on multiSelectValues.parent.ID = answerId
                          };

  @readonly
  entity QuestionnaireFieldVH          as
    projection on db.QuestionnaireFieldVH {
      *
    }
    order by
      displayOrder asc;


  @readonly
  entity CertificateTypeVH             as projection on db.CertificateTypeVH;

  @readonly
  entity ContactTypeVH                 as projection on db.ContactTypeVH;

  @readonly
  entity EmployeeRoleVH                as projection on db.EmployeeRoleVH;

  @(restrict: [{
    grant: ['*'],
    to   : ['SourcingVendorAdmin']
  }])
  action   toggleUserStatus(activate : Boolean, email : String);

  action   submitQuestionnaire(resultsId : UUID,
                               departmentId : db.QuestionnaireId,
                               isSubmit : Boolean,
                               answers : array of QuestionnaireAnswers) returns String;

  function getInitialInfo()                                             returns db.VendorPortalInitialInfo;

}
