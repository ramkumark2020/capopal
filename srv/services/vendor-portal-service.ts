import cds from "@sap/cds";
import { UsersList, Certificate } from "#cds-models/VendorManagementService";
import { autoInjectable, container } from "tsyringe";
import { CertificationStatus, VendorPortalInitialInfo } from "#cds-models/opal/esourcing";
import { XSSCOPES } from "../literals/constants";
import { EmailService } from "./email-service";
import { VendorService } from "./vendor-management-service";

@autoInjectable()
export class VendorPortalHelperService {
    emailService: EmailService = container.resolve(EmailService);
    vendorManagementService: VendorService = container.resolve(VendorService);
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

    /**
     * Handles the logic to set the status of a certificate before it is created.
     *
     * @param data - The certificate object to be processed.
     *
     * The method evaluates the `expiryDate` of the certificate and assigns a status:
     * - If the `expiryDate` is in the past, the status is set to `CertificationStatus.Expired`.
     * - If the `expiryDate` is within the next 14 days, the status is set to `CertificationStatus.Expiring`.
     * - Otherwise, the status is set to `CertificationStatus.Active`.
     */
    public async beforeCertificateCreate(data: Certificate): Promise<string> {
        if (data) {
            if (data.expiryDate && new Date(data.expiryDate) < new Date()) {
                return CertificationStatus.Expired;
            } else if (data.expiryDate && new Date(data.expiryDate) < new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)) {
                return CertificationStatus.Expiring;
            } else {
                return CertificationStatus.Active;
            }
        }
        return "";
    }
    /**
     *  Send email to vendor when certificate is created
     * @param data
     */
    public async onAfterCertificateCreate(data: Certificate): Promise<void> {
        const { Vendors } = cds.entities("opal.esourcing");
        const vendor = await cds.run(SELECT.one.from(Vendors).where({ ID: data.vendor_ID }));
        if (!vendor) {
            throw new Error("Vendor not found");
        }
        this.vendorManagementService.setVendorCertificateStatus(vendor);
        this.emailService.sendVendorCertificateSubmittedEmail(vendor.ID as string, vendor.name as string);
    }
}
