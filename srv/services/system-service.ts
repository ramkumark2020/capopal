import { autoInjectable, container } from "tsyringe";
import { DestinationService } from "../integrations/destination-service";
export type PortalName = "vendor-mgt" | "vendor-portal" | "contract-mgt";

@autoInjectable()
export default class SystemService {
    readonly destService: DestinationService = container.resolve(DestinationService);
    /**
     * Returns app launch URL for the front-end apps
     * @param portal The name of the portal. Must match with PortalName type values
     * @returns Portal URL without detail page navigations. Just the app launch URL
     */
    public async getFrontEndPortalURL(portal: PortalName) {
        switch (portal) {
            case "vendor-portal":
                return process.env?.VendorPortalUrl;
            case "vendor-mgt":
                return process.env?.WorkzoneBaseUrl + "#VendorMgmt-manage?sap-ui-app-id-hint=saas_approuter_au.com.opal.esource.vendormgmt";
            case "contract-mgt":
                return process.env?.WorkzoneBaseUrl + "#ContractMgmt-manage?sap-ui-app-id-hint=saas_approuter_au.com.opal.esource.contractmgmt";
            default:
                return "";
        }
    }

    public getCAPServiceURL() {
        return process.env?.CAPServiceURL;
    }
}
