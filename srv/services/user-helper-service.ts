import { UsersList } from "#cds-models/VendorManagementService";
import cds from "@sap/cds";

import { autoInjectable } from "tsyringe";

@autoInjectable()
export class UserHelperService {
    /**
     * Retrieves a user's details from the database based on their email address.
     * @param email - The email address of the user to retrieve.
     * @returns {Promise<Users>} - The user entity corresponding to the email address.
     */
    public async getHanaUserByEmail(email: string) {
        const { BTPIASUsers } = cds.entities("opal.esourcing");
        return await cds.run(SELECT.one.from(BTPIASUsers).where({ email: email }));
    }
    /**
     * Method to get sourcing managers
     * @returns List of users
     */
    public async getSourcingManagers() {
        const { SourcingManagersVH } = cds.entities("opal.esourcing");
        return await cds.run(SELECT.from(SourcingManagersVH));
    }
    public async getPorfolioManagers() {
        const { PortfolioManagers } = cds.entities("opal.esourcing");
        return await cds.run(SELECT.from(PortfolioManagers));
    }
    /**
     * Method to get sourcing managers for Vendor
     * @param vendorId - Vendor ID
     * @returns List of users
     */

    public async getSourcingManagersByVendor(vendorId: string): Promise<UsersList[]> {
        const { UsersList } = cds.entities("opal.esourcing");
        const sourcingManagers: UsersList[] = await SELECT.from(UsersList).where({ vendor_ID: vendorId, type: "Sourcing Manager" });
        return sourcingManagers;
    }
    /**
     * Method to get vendor users
     * @param vendorId - Vendor ID
     * @returns List of users
     */
    public async getVendorUsers(vendorId: string | null | undefined): Promise<UsersList[]> {
        if (!vendorId) {
            return [];
        }
        const { UsersList } = cds.entities("opal.esourcing");
        const vendorUsers: UsersList[] = await SELECT.from(UsersList).where({ vendor_ID: vendorId, type: "Vendor Users" });
        return vendorUsers;
    }

    /**
     * Method to get contract level 2 approvers / GM Sourcing
     * @returns List of users
     */
    public async getGMSourcing() {
        const { GMSourcing } = cds.entities("opal.esourcing");
        return await SELECT.from(GMSourcing);
    }

    /**
     * Method to get procurement approvers
     * @returns List of users
     */
    public async getProcurementApprovers() {
        const { ProcurementApprovers } = cds.entities("opal.esourcing");
        return await SELECT.from(ProcurementApprovers);
    }
    /**
     * Method to get environmental approvers
     * @returns List of users
     */
    public async getEnvironmentalApprovers() {
        const { EnvironmentalApprovers } = cds.entities("opal.esourcing");
        return await SELECT.from(EnvironmentalApprovers);
    }
    /**
     * Method to get health and safety approvers
     * @returns List of users
     */
    public async getHealthAndSafetyApprovers() {
        const { HealthSafetyApprovers } = cds.entities("opal.esourcing");
        return await SELECT.from(HealthSafetyApprovers);
    }

    /**
     * Checks if a vendor user exists in the system based on the provided email.
     *
     * @param email - The email address of the user to check.
     * @returns A promise that resolves to `true` if the user exists, otherwise `false`.
     */
    public async checkVendorUserExist(email: string) {
        const { UsersList } = cds.entities("opal.esourcing");
        const user = await SELECT.one.from(UsersList).where({ email: email });
        if (user) {
            return true;
        }
        return false;
    }
}
