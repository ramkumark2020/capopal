import { Books } from "#cds-models/CatalogService";
import cds, { Request } from "@sap/cds";
export class CatalogService extends cds.ApplicationService {
    init() {
        this.before("READ", Books, async (req: Request) => {
            console.log(`Call received from : ${req.user.id}`);
        });

        return super.init();
    }
}
