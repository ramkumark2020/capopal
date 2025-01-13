import { Vendors } from "#cds-models/VendorManagementService";
import cds, { Request } from "@sap/cds";
export class VendorManagementService extends cds.ApplicationService {
    init() {
        this.before("READ", Vendors, async (req: Request) => {
            console.log(`Call received from : ${req.user.id}`);
        });

        return super.init();
    }
}
