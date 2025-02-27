import cds from "@sap/cds";
import { UsersList } from "#cds-models/VendorManagementService";
import { autoInjectable } from "tsyringe";
@autoInjectable()
export class VendorPortalHelperService {
    /**
     * Read vendor for user
     * @param email
     *
     * @returns VendorID
     *
     */
    public async getVendorId(email: string): Promise<string | undefined | null> {
        const { UsersList } = cds.entities("opal.esourcing");
        const user: UsersList = await cds.run(SELECT.one.from(UsersList).where({ email: email }));
        if (!user) {
            throw new Error("User not found");
        } else {
            return user?.vendor_ID;
        }
    }
}
