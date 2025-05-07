import logger from "cf-nodejs-logging-support";
import SapCfAxios, { AxiosResponse } from "sap-cf-axios";
import { CONTENTTYPES, DESTINATIONS, OPALCONSTANTS } from "../literals/constants";
import { IASGroup, IASGroupUsers, IASUserType, MyError, UserAndGroups } from "../types/common-types";
import { RetryTemplate } from "../utils/retry-template";
import { BTPIASUser, IASUser as BTPToIASUser } from "#cds-models/opal/esourcing";
import { randomUUID, UUID } from "crypto";
const axios = SapCfAxios(DESTINATIONS.IAS);

/**
 * Provides static methods for managing user identities and group memberships
 * in an Identity Authentication Service (IAS) environment.
 */
export abstract class IdentityAuthentication {
    /**
     * Fetches all users from the IAS system and maps their data into a structured format.
     * This method paginates through the IAS user endpoint to compile a comprehensive list.
     * @returns A promise that resolves to an object containing arrays of users and user groups, or undefined if an error occurs.
     */
    public static async getUsers(): Promise<UserAndGroups | undefined> {
        try {
            let keepReading = true;
            const url = "/scim/Users";
            const top = 1000;
            let skip = 0;
            const userAndGroup: UserAndGroups = {
                btpIASUsers: [],
                btpIASUsersGroups: []
            };
            do {
                const response: AxiosResponse = await RetryTemplate.executeFuncWithRetries(() => axios.get(url + `?count=${top}&startIndex=${skip}`));
                if (response?.data?.Resources?.length > 0) {
                    const usersResponse: IASUserType[] = response.data.Resources;
                    usersResponse.forEach((user) => {
                        const btpUser = this.mapIASUserInfo(user);
                        userAndGroup.btpIASUsers.push(btpUser);
                        if (btpUser.userGroup) {
                            userAndGroup.btpIASUsersGroups.push(...btpUser.userGroup);
                        }
                    });
                    if (usersResponse.length < top) {
                        keepReading = false;
                    } else {
                        skip += top;
                    }
                }
            } while (keepReading);
            return userAndGroup;
        } catch (error) {
            const e = error as MyError;
            logger.error(e?.message);
        }
    }

    /**
     * Fetches all groups from the IAS system.
     * @returns A promise that resolves to an array of groups, or undefined if an error occurs.
     */
    public static async getIASGroups(): Promise<IASGroup[] | undefined> {
        try {
            const url = `/scim/Groups`;

            let retries = 0;
            while (retries < 3) {
                try {
                    const response: AxiosResponse = await axios.get(url);
                    return response?.data?.Resources || [];
                } catch (error) {
                    const e = error as MyError;
                    if (e.code === "ECONNRESET") retries++;
                    else throw error;
                }
            }
        } catch (error) {
            const e = error as MyError;
            logger.error(e?.message);
        }
    }

    /**
     * Converts an IASUser object from the IAS API into a BTPIASUser object used within our system.
     * @param iasUser The user information retrieved from IAS.
     * @returns A transformed user object including extended properties like user groups.
     */
    public static mapIASUserInfo(iasUser: IASUserType): BTPIASUser {
        const hanaUser: BTPIASUser = {
            ID: iasUser.id,
            displayName: iasUser.displayName,
            iasUserType: iasUser.userType,
            firstName: iasUser.name.givenName,
            lastName: iasUser.name.familyName,
            isActive: iasUser.active,
            email: iasUser.emails[0]?.value,
            emailVerified: iasUser["urn:ietf:params:scim:schemas:extension:sap:2.0:User"].mailVerified,
            phoneNumber: iasUser.phoneNumbers?.[0]?.value
        };
        if (iasUser.meta["groups.cnt"] > 0) {
            hanaUser.userGroup = iasUser.groups.map((group) => ({
                groupId: group.value,
                user_ID: iasUser.id
            }));
        }
        return hanaUser;
    }

    /**
     * Deletes a user from the IAS system based on the user UUID.
     * @param userUUID The UUID of the user to delete.
     * @returns A promise resolving to the Axios response from the delete operation, or undefined if an error occurs.
     */
    public static async deleteUser(userUUID: string): Promise<AxiosResponse | undefined> {
        try {
            const url = `/scim/Users/${userUUID}`;
            return await RetryTemplate.executeFuncWithRetries(() =>
                axios.delete(url, {
                    headers: { "Content-Type": CONTENTTYPES.IAS_CONTENTTYPE }
                })
            );
        } catch (error) {
            const e = error as MyError;
            logger.error(e?.message);
            throw error;
        }
    }

    /**
     * Creates a new user account in the IAS system with specific attributes.
     * @param user The user data to create the account with.
     * @param targetUrl The target URL for the IAS service.
     * @returns A promise resolving to the Axios response from the create operation, or undefined if an error occurs.
     */
    public static async createIASAccount(user: BTPToIASUser, targetUrl: string): Promise<IASUserType | undefined> {
        try {
            const url = `/scim/Users`;
            const isInternalUser = user.email?.endsWith(OPALCONSTANTS.EMAIL);
            const payload = this.formatCreatePayload(user, !!isInternalUser, targetUrl);
            let retries = 0;
            while (retries < 3) {
                try {
                    const oResponse = await axios.post(url, payload, {
                        headers: {
                            "Content-Type": CONTENTTYPES.IAS_CONTENTTYPE
                        }
                    });
                    return oResponse?.data;
                } catch (error) {
                    const e = error as MyError;
                    if (e.code === "ECONNRESET") retries++;
                    else throw error;
                }
            }
        } catch (error) {
            const e = error as MyError;
            logger.error(e?.message);
            throw error;
        }
    }

    /**
     * Creates multiple user accounts in the Identity Access Management (IAM) system using a bulk SCIM request.
     * This method allows for efficient creation of multiple user accounts by reducing the number of HTTP calls made.
     *
     * @param iasUserData Array of user data conforming to the BTPToIASUser interface.
     * @returns AxiosResponse if successful, undefined if an error occurs after the retry limit is reached.
     */
    public static async createIASUserInBulk(iasUserData: BTPToIASUser[], targetUrl: string): Promise<AxiosResponse | undefined> {
        const url = `/scim/Bulk`;
        const oBulkPayload = {
            schemas: ["urn:ietf:params:scim:api:messages:2.0:BulkRequest"],
            Operations: [] as unknown[]
        };

        iasUserData.forEach((user) => {
            const isInternalUser = user.email?.endsWith(OPALCONSTANTS.EMAIL);
            oBulkPayload.Operations.push({
                method: "POST",
                bulkId: randomUUID(),
                path: "/Users",
                data: this.formatCreatePayload(user, !!isInternalUser, targetUrl)
            });
        });
        let retries = 0;
        while (retries < 3) {
            try {
                const response = await axios.post(url, oBulkPayload, {
                    headers: {
                        "Content-Type": CONTENTTYPES.IAS_CONTENTTYPE
                    }
                });
                return response;
            } catch (error) {
                const e = error as MyError;
                if (e.code === "ECONNRESET") retries++;
                else throw error;
            }
        }
    }
    /**
     * Add group memberships for multiple users in the IAM system using a bulk SCIM request.
     * This method can be used to either add or remove users from specified groups.
     *
     * @param groupUsers Array of objects detailing user and group associations.
     * @param operation Type of operation ('add' or 'remove').
     * @returns AxiosResponse if successful, undefined if an error occurs after the retry limit is reached.
     */

    public static async addGroupsToUsers(groupUsers: IASGroupUsers[]): Promise<AxiosResponse | undefined> {
        const url = `/scim/Bulk`;
        const oBulkPayload = {
            schemas: ["urn:ietf:params:scim:api:messages:2.0:BulkRequest"],
            Operations: [] as unknown[]
        };
        groupUsers.forEach((groupUser: IASGroupUsers) => {
            oBulkPayload.Operations.push(this.formatGroupsToUserPayload(groupUser.userId, groupUser.groupId, "add"));
        });
        let retries = 0;
        while (retries < 3) {
            try {
                const response = await axios.post(url, oBulkPayload, {
                    headers: {
                        "Content-Type": CONTENTTYPES.IAS_CONTENTTYPE
                    }
                });
                return response;
            } catch (error) {
                const e = error as MyError;
                if (e.code === "ECONNRESET") retries++;
                else throw error;
            }
        }
    }

    /**
     * Remove group memberships for multiple users in the IAM system using a bulk SCIM request.
     * This method can be used to either add or remove users from specified groups.
     *
     * @param groupUsers Array of objects detailing user and group associations.
     * @param operation Type of operation ('add' or 'remove').
     * @returns AxiosResponse if successful, undefined if an error occurs after the retry limit is reached.
     */

    public static async removeGroupsFromUsers(groupUsers: IASGroupUsers[]): Promise<AxiosResponse | undefined> {
        const url = `/scim/Bulk`;
        const oBulkPayload = {
            schemas: ["urn:ietf:params:scim:api:messages:2.0:BulkRequest"],
            Operations: [] as unknown[]
        };
        groupUsers.forEach((groupUser: IASGroupUsers) => {
            oBulkPayload.Operations.push(this.formatGroupsToUserPayloadForRemoval(groupUser.userId, groupUser.groupId, "remove"));
        });
        let retries = 0;
        while (retries < 3) {
            try {
                const response = await axios.post(url, oBulkPayload, {
                    headers: {
                        "Content-Type": CONTENTTYPES.IAS_CONTENTTYPE
                    }
                });
                return response;
            } catch (error) {
                const e = error as MyError;
                if (e.code === "ECONNRESET") retries++;
                else throw error;
            }
        }
    }

    /**
     * Helper function to format the payload for creating a new IAS user.
     * @param user The user data to be formatted.
     * @returns A properly formatted payload for the IAS user creation endpoint.
     */
    private static formatCreatePayload(user: BTPToIASUser, isInternalUser: boolean, targetUrl: string) {
        return {
            schemas: ["urn:ietf:params:scim:schemas:core:2.0:User", "urn:ietf:params:scim:schemas:extension:sap:2.0:User"],
            id: user.id,
            userName: user.email,
            name: {
                familyName: user.name?.familyName,
                givenName: user.name?.givenName
            },
            displayName: user.displayName,
            userType: isInternalUser ? "employee" : "public",
            active: user.active,
            emails: [
                {
                    value: user.email,
                    primary: true
                }
            ],
            "urn:ietf:params:scim:schemas:extension:sap:2.0:User": {
                targetUrl: targetUrl,
                sendMail: !isInternalUser,
                passwordDetails: {
                    policy: "https://aakdktbgv.accounts.ondemand.com/service/password/policy/67a0118797888246d728abbf/1.0"
                }
            }
        };
    }
    /**
     * Formats the payload for a SCIM patch operation to modify user group memberships.
     *
     * @param userId The user's unique identifier.
     * @param group The group's name or identifier.
     * @param operation The operation to perform ('add' or 'remove').
     * @returns The formatted payload object for the SCIM request.
     */
    private static formatGroupsToUserPayload(userId: string, group: string, operation: string) {
        return {
            method: "PATCH",
            bulkId: randomUUID(),
            path: "/Groups/" + group,
            data: {
                schemas: ["urn:ietf:params:scim:api:messages:2.0:PatchOp"],
                Operations: [
                    {
                        op: operation,
                        path: "members",
                        value: [
                            {
                                value: userId
                            }
                        ]
                    }
                ]
            }
        };
    }
    /**
     * Formats the payload for a SCIM patch operation to modify user group memberships.
     *
     * @param userId The user's unique identifier.
     * @param groupId The group's unique identifier.
     * @param operation The operation to perform ('add' or 'remove').
     * @returns The formatted payload object for the SCIM request.
     */
    private static formatGroupsToUserPayloadForRemoval(userId: string, groupId: string, operation: string) {
        return {
            method: "PATCH",
            bulkId: randomUUID(),
            path: "/Groups/" + groupId,
            data: {
                schemas: ["urn:ietf:params:scim:api:messages:2.0:PatchOp"],
                Operations: [
                    {
                        op: operation,
                        path: 'members[value eq "' + userId + '"]'
                    }
                ]
            }
        };
    }

    /**
     * Toggles a user's active status in the IAM system using a SCIM patch operation.
     *
     * @param ID The unique identifier of the user whose status needs toggling.
     * @param activate Boolean indicating whether to activate (true) or deactivate (false) the user.
     * @returns A promise that resolves when the operation is complete.
     */
    public static async toggleUserStatus(ID: UUID, activate: boolean): Promise<void> {
        const url = `/scim/Users/${ID}`;
        await this.runPatchOperation(url, {
            schemas: ["urn:ietf:params:scim:api:messages:2.0:PatchOp"],
            Operations: [
                {
                    op: "replace",
                    value: {
                        active: activate
                    }
                }
            ]
        });
    }

    /**
     * Executes a PATCH request to the specified URL, handling retries for recoverable errors.
     *
     * @param url The URL to which the PATCH request is sent.
     * @param payload The data payload for the PATCH request.
     * @param ignoreContentTypeHeader Optionally ignore setting the 'Content-Type' header.
     * @returns A promise that resolves to the Axios response or undefined after retries.
     */
    private static async runPatchOperation(url: string, payload: object, ignoreContentTypeHeader?: boolean): Promise<AxiosResponse | undefined> {
        let retries = 0;
        while (retries < 3) {
            try {
                return await axios.patch(url, payload, {
                    ...(!ignoreContentTypeHeader && {
                        headers: {
                            "Content-Type": CONTENTTYPES.IAS_CONTENTTYPE
                        }
                    })
                });
            } catch (error) {
                const e = error as MyError;
                if (e.code === "ECONNRESET") retries++;
                else throw error;
            }
        }
    }
}
