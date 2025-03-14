import cds from "@sap/cds";
import { UsersList } from "#cds-models/VendorManagementService";
import { autoInjectable, container } from "tsyringe";
import { VendorPortalInitialInfo } from "#cds-models/opal/esourcing";
import { XSSCOPES } from "../literals/constants";
import { Certificate } from "#cds-models/VendorPortalService";
import { EmailService } from "./email-service";

@autoInjectable()
export class VendorPortalHelperService {
    emailService: EmailService = container.resolve(EmailService);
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

    public async onAfterCertificateCreate(data: Certificate): Promise<void> {
        const { Vendors } = cds.entities("opal.esourcing");
        const vendor = await cds.run(SELECT.one.from(Vendors).where({ vendor_ID: data.vendor_ID }));
        this.emailService.sendVendorCertificateSubmittedEmail(vendor.ID as string, vendor.name as string);
    }
}
