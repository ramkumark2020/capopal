using opal.esourcing as my from '../db/schema';

@(requires: ['authenticated-user'])
@(path: 'catalog-service')
service CatalogService {
    @readonly
    entity Books as projection on my.Books;

    type FOO : {
        key ID : String;
    };

}
