import { BTPIASGroup, BTPIASUsersGroup, IASUser } from "#cds-models/opal/esourcing";
import { Users, UsersList } from "#cds-models/VendorManagementService";
import cds from "@sap/cds";
import { randomUUID } from "crypto";
import { autoInjectable, container } from "tsyringe";
import { GeneralHTTPException } from "../exceptions/custom-exceptions";
import { I18n } from "../i18n/i18n";
import { IdentityAuthentication } from "../integrations/ias-service";
import { OPALCONSTANTS } from "../literals/constants";
import { ExternalVendorUserRole } from "../literals/enums";
import { IASGroupUsers, MyError } from "../types/common-types";
import SystemService from "./system-service";

@autoInjectable()
export class UserManagementHelperService {
    readonly systemService: SystemService = container.resolve(SystemService);
    /**
     * Handles daily tasks for the user management service.
     * This method is called once a day to perform tasks such as fetching and updating IAS users and groups.
     * It is intended to be used in a scheduled job or as part of a daily batch process.
     */
    public async handleDailyTasks() {
        this.fetchAndUpdateIASUsers();
        this.fetchIASGroups();
    }
    /**
     * Fetches users and their groups from the IAS system and updates the corresponding entries in the local database.
     * This method handles both the retrieval of user data from an external identity service and the synchronization of that data with local database entities.
     *
     * Workflow:
     * 1. Retrieves user and group data from the IAS system using the IdentityAuthentication.getUsers method.
     * 2. Connects to the local database and accesses the relevant entities.
     * 3. Performs an upsert operation for users and user groups, which inserts new entries and updates existing ones based on primary key constraints.
     *
     * @throws {Error} Throws an error if there is a problem connecting to the database or executing the database operations.
     */
    public async fetchAndUpdateIASUsers() {
        const userAndGroup = await IdentityAuthentication.getUsers();
        const { BTPIASUsers, BTPIASUsersGroups } = cds.entities("opal.esourcing");
        if (userAndGroup != undefined) {
            await cds.run(UPSERT.into(BTPIASUsers).entries(userAndGroup?.btpIASUsers));
            await cds.run(UPSERT.into(BTPIASUsersGroups).entries(userAndGroup?.btpIASUsersGroups));
        }
    }

    /**
     * Fetches IAS (Identity Authentication Service) groups and upserts them into the BTPIASGroups entity.
     *
     * This method retrieves IAS groups using the `IdentityAuthentication.getIASGroups` method,
     * transforms the data into the `BTPIASGroup` format, and then upserts the transformed data
     * into the `BTPIASGroups` entity in the `opal.esourcing` namespace.
     *
     * @returns {Promise<void>} A promise that resolves when the operation is complete.
     */
    public async fetchIASGroups() {
        const iasGroups = await IdentityAuthentication.getIASGroups();
        const btpIASGroup: BTPIASGroup[] = [];
        if (!iasGroups) return;
        for (const iasGroup of iasGroups) {
            const group: BTPIASGroup = {
                groupDisplayName: iasGroup.displayName,
                groupName: iasGroup["urn:sap:cloud:scim:schemas:extension:custom:2.0:Group"].name,
                groupId: iasGroup.id
            };
            btpIASGroup.push(group);
        }
        const { BTPIASGroups } = cds.entities("opal.esourcing");
        await UPSERT.into(BTPIASGroups).entries(btpIASGroup);
    }

    /**
     * Toggles the activation status of a user in the database and synchronizes this change with an external Identity Authentication Service.
     *
     * @param email The email address of the user whose status is to be toggled. This value is case-insensitive.
     * @param activate A boolean indicating whether to activate (true) or deactivate (false) the user.
     * @param loggedInUserID The user ID of the person performing the operation, used to prevent a user from deactivating themselves.
     *
     * @throws GeneralHTTPException Thrown if the input is invalid, the operation is unauthorized, or the user cannot be found.
     *
     * Workflow:
     * 1. Validates input parameters for completeness and correctness.
     * 2. Checks if the operation is self-targeted, which is disallowed.
     * 3. Fetches the user's details from the database based on their email.
     * 4. If the user exists, toggles their activation status in the database and synchronizes with the Identity Authentication Service.
     *
     * Note:
     * - This operation requires that the user performing the action has the appropriate permissions to modify user statuses.
     * - The email comparison is case-insensitive to ensure user-friendliness and prevent common errors.
     */
    public async toggleUserStatus(email: string, activate: boolean) {
        const targetUserName = email.toLocaleLowerCase();
        const activation = activate;
        if (!targetUserName || activation == null || activation === undefined) {
            throw new GeneralHTTPException(await I18n.getTextfromi18n("ERR_BAD_REQUEST"), 400);
        }
        const { BTPIASUsers, UsersList } = cds.entities("opal.esourcing");
        const userData = await SELECT.one.from(BTPIASUsers).where({ email: email }).columns("ID", "email", "userType");
        if (userData?.ID === undefined) throw new GeneralHTTPException(await I18n.getTextfromi18n("ERR_USER_NOT_FOUND", [email]), 400);
        await IdentityAuthentication.toggleUserStatus(userData.ID, activation);
        return await UPDATE(UsersList).where({ email: email }).set({ isActive: activation });
    }

    /**
     * Creates one or more users in an external Identity Authentication Service based on a list of user data provided.
     *
     * @param vendorUsers An array of user entities to be created in IAS. If undefined, the method performs no action.
     * @param req The request object, used for error handling context.
     *
     * Workflow:
     * 1. Maps each vendor user entity into the IAS user format.
     * 2. Depending on the number of users, calls a single user creation or a bulk user creation method in the Identity Authentication Service.
     * 3. Handles any errors that occur during the IAS communication.
     *
     * Note:
     * - This method is designed to be used with batch operations where multiple users might be created at once.
     * - It provides robust error handling to manage partial failures or communication errors with the IAS.
     */
    public async createUsersInIAS(vendorUsers: Users | undefined) {
        const iasUsers: IASUser[] = [];
        const iasUser: IASUser = {};
        vendorUsers?.forEach(async (user) => {
            iasUser.id = randomUUID();
            iasUser.active = true;
            iasUser.name = {
                familyName: user.lastName,
                givenName: user.firstName
            };
            iasUser.email = user.email;
            iasUser.displayName = user.displayName;
            iasUser.role = user.role == OPALCONSTANTS.ADMIN ? ExternalVendorUserRole.Admin : ExternalVendorUserRole.Representative;

            iasUsers.push(iasUser);
        });
        try {
            const portalUrl = await this.systemService.getFrontEndPortalURL("vendor-portal");
            if (iasUsers.length == 1) {
                const user = await IdentityAuthentication.createIASAccount(iasUsers[0], portalUrl ?? "");
                if (user) {
                    const iasGroupUser: IASGroupUsers = {
                        groupId: iasUsers[0].role ? await this.getIASGroupIdByName(iasUsers[0].role) : "",
                        userId: user.id ? user.id : ""
                    };
                    await IdentityAuthentication.addGroupsToUsers([iasGroupUser]);
                    const btpIASUser = IdentityAuthentication.mapIASUserInfo(user);
                    const { BTPIASUsers, BTPIASUsersGroups } = cds.entities("opal.esourcing");
                    await cds.run(UPSERT.into(BTPIASUsers).entries(btpIASUser));
                    if (btpIASUser?.userGroup && btpIASUser?.userGroup?.length > 0) {
                        const btpIASUserGroup: BTPIASUsersGroup[] = btpIASUser?.userGroup;
                        await cds.run(UPSERT.into(BTPIASUsersGroups).entries(btpIASUserGroup));
                    }
                }
            } else if (iasUsers.length > 1) {
                await IdentityAuthentication.createIASUserInBulk(iasUsers, portalUrl ?? "");
                const iasGroupUsers: IASGroupUsers[] = [];
                iasUsers.forEach(async (iasUser) => {
                    iasGroupUsers.push({
                        groupId: iasUsers[0].role ? await this.getIASGroupIdByName(iasUsers[0].role) : "",
                        userId: iasUser.id ? iasUser.id : ""
                    });
                });
                await IdentityAuthentication.addGroupsToUsers(iasGroupUsers);
            }
        } catch (error) {
            const e = error as MyError;
            throw new Error(e.response.data.detail);
        }
    }

    /**
     * Toggles the user groups of a user in the Identity Authentication Service.
     * This method is used to add or remove a user from a group in the IAS.
     *
     * @param userId The ID of the user whose groups are to be toggled.
     * @param groupToAdd The group to add the user to.
     * @param groupToRemove The group to remove the user from.
     *  */
    public async toggleUserGroups(userId: string, groupToAdd: string, groupToRemove: string) {
        const iasGroupUser: IASGroupUsers = {
            groupId: await this.getIASGroupIdByName(groupToAdd),
            userId: userId
        };
        await IdentityAuthentication.addGroupsToUsers([iasGroupUser]);
        const iasGroupUserRemove: IASGroupUsers = {
            groupId: await this.getIASGroupIdByName(groupToRemove),
            userId: userId
        };
        await IdentityAuthentication.removeGroupsFromUsers([iasGroupUserRemove]);
    }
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
        const { HealthAndSafetyApprovers } = cds.entities("opal.esourcing");
        return await SELECT.from(HealthAndSafetyApprovers);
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

    /**
     * Method to get Group Id by group name
     * @param groupName
     * @returns
     */
    private async getIASGroupIdByName(groupName: string) {
        const { BTPIASGroups } = cds.entities("opal.esourcing");
        const group = await SELECT.one.from(BTPIASGroups).where({ groupName: groupName });
        return group?.groupId;
    }
}
