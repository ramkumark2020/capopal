import cds from "@sap/cds";
import { UsersList } from "#cds-models/VendorManagementService";
import { autoInjectable } from "tsyringe";
import { VendorPortalInitialInfo } from "#cds-models/opal/esourcing";
import { XSSCOPES } from "srv/literals/constants";
@autoInjectable()
export class VendorPortalHelperService {
    /**
     *  Get initial info for vendor portal
     * @param email
     * @param jwt
     * @returns
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async getInitialInfo(email: string, jwt: any): Promise<VendorPortalInitialInfo | undefined | null> {
        const { UsersList } = cds.entities("opal.esourcing");
        const user: UsersList = await cds.run(SELECT.one.from(UsersList).where({ email: email }));
        const clientId = jwt.clientId?.replace("sb-", "");
        const userScopes: string[] = jwt.scopes;
        const isVendorAdmin = userScopes.includes(`${clientId}.${XSSCOPES.VENDOR_ADMIN}`);
        if (!user) {
            throw new Error("User not found");
        } else {
            return {
                vendorId: user?.vendor_ID,
                isVendorAdmin: isVendorAdmin
            };
        }
    }
}
