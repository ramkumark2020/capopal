using opal.esourcing as db from '../db/schema';

@(requires: [
    'authenticated-user',
    'system-user'
])
@(path: 'catalog-service')
service CatalogService {
    entity Books as projection on db.Books;
}
