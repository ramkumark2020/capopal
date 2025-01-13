using opal.esourcing as db from '../db/schema';

@(requires: [
    'authenticated-user',
    'system-user'
])
@(path: 'vendor-management')
service VendorManagementService {
    entity Vendors as projection on db.Vendors;
}
