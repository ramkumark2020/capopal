namespace opal.esourcing;

@assert.unique: {MasterData: [
    category,
    code
]}
entity MasterData {
        @mandatory
    key category            : String(255)          @Common.Label: 'Category'; 

        @mandatory
        categoryDescription : String(255)          @Common.Label: 'Category Description'; 

        @mandatory
    key code                : String(100)          @Common.Label: 'Code'; 

        parent              : Association to MasterData;

        @mandatory
        description         : String(255)          @Common.Label: 'Description'; 

        @mandatory
        active              : Boolean default true @Common.Label: 'Active';
        sortOrder           : Integer;
        extraInfo           : String
}