namespace opal.esourcing;

using {
    cuid,
    managed,
} from '@sap/cds/common';

entity Questionnaire : cuid {      
    templateName : String(100);
    version            : String;   
}