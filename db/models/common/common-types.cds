namespace opal.esourcing;

type VendorName   : String(100);
type Email        : String(50);

@assert.range
type ContractType : String enum { //TODO fix the values, sample only
    ![TypeA] = 'TypeA';
    ![TypeB] = 'TypeB';
}
