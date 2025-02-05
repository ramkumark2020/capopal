import logger from "cf-nodejs-logging-support";
import SapCfAxios, { AxiosResponse } from "sap-cf-axios";
import { CONTENTTYPES, DESTINATIONS } from "../literals/constants";
import { IASGroup, IASUser, MyError, UserAndGroups } from "../types/common-types";
import { RetryTemplate } from "../utils/retry-template";
import { BTPIASUser, BTPIASUsersGroup, User } from "#cds-models/opal/esourcing";
const axios = SapCfAxios(DESTINATIONS.IAS);

export abstract class IdentityAuthentication {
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
            const btpUsers: BTPIASUser[] = [];
            const btpUserGroups: BTPIASUsersGroup[] = [];
            do {
                const response: AxiosResponse = await RetryTemplate.executeFuncWithRetries(() => axios.get(url + `?count=${top}&startIndex=${skip}`));
                if (response?.data?.Resources?.length > 0) {
                    const usersResponse: Array<IASUser> = response.data.Resources;
                    usersResponse.forEach((user) => {
                        const btpUser = this.mapIASUserInfo(user);
                        btpUsers.push(btpUser);
                        if (btpUser.userGroup) {
                            btpUserGroups.push(...btpUser.userGroup);
                        }
                    });
                    if (usersResponse.length < top) {
                        keepReading = false;
                    } else {
                        skip += top;
                    }
                }
            } while (keepReading);
            userAndGroup.btpIASUsers = btpUsers;
            userAndGroup.btpIASUsersGroups = btpUserGroups;
            return userAndGroup;
        } catch (error) {
            const e = error as MyError;
            logger.error(e?.message);
        }
    }

    public static mapIASUserInfo(iasUser: IASUser) {
        const hanaUser: BTPIASUser = {};
        hanaUser.ID = iasUser.id;
        hanaUser.displayName = iasUser.displayName;
        hanaUser.iasUserType = iasUser.userType;
        hanaUser.firstName = iasUser.name.givenName;
        hanaUser.lastName = iasUser.name.familyName;
        hanaUser.isActive = iasUser.active;
        hanaUser.email = iasUser.emails[0]?.value;
        hanaUser.emailVerified = iasUser["urn:ietf:params:scim:schemas:extension:sap:2.0:User"].mailVerified;
        hanaUser.phoneNumber = iasUser.phoneNumbers?.[0]?.value;
        if (
            hanaUser.phoneNumber !== undefined &&
            hanaUser.countryCode !== null &&
            hanaUser.countryCode !== undefined &&
            hanaUser.phoneNumber.indexOf(hanaUser.countryCode) !== -1
        ) {
            hanaUser.phoneNumber = "0" + hanaUser.phoneNumber.substring(3);
        }
        if (iasUser.meta["groups.cnt"] > 0) {
            hanaUser.userGroup = iasUser.groups.map((group) => ({
                groupId: group.value,
                groupName: group.display,
                user_ID: iasUser.id
            }));
        }

        return hanaUser;
    }
    public static async deleteUser(userUUID: string): Promise<AxiosResponse | undefined> {
        try {
            let retries = 0;
            while (retries < 3) {
                try {
                    const url = `/scim/Users/${userUUID}`;
                    const response: AxiosResponse = await axios.delete(url, {
                        ...{
                            headers: {
                                "Content-Type": CONTENTTYPES.IAS_CONTENTTYPE
                            }
                        }
                    });
                    return response;
                } catch (error) {
                    const e = error as MyError;
                    if (e?.code === "ECONNRESET") retries++;
                    else throw error;
                }
            }
        } catch (error) {
            const e = error as MyError;
            logger.error(e?.message);
        }
    }

    public static async getIASGroupByName(name: string): Promise<IASGroup | undefined> {
        try {
            const url = `/scim/Groups?filter=urn:sap:cloud:scim:schemas:extension:custom:2.0:Group:name eq "${name}"`;
            let retries = 0;
            while (retries < 3) {
                try {
                    const response: AxiosResponse = await axios.get(url);
                    return response?.data?.Resources.length ? response?.data?.Resources[0] : null;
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
     * incomplete
     * Create user record in IAS with status active on internal user’s pending activation approval
     * @param user
     */
    public static async createIASAccount(user: User): Promise<AxiosResponse | undefined> {
        try {
            const url = `/scim/Users`;
            const payload = {
                schemas: ["urn:ietf:params:scim:schemas:core:2.0:User", "urn:ietf:params:scim:schemas:extension:sap:2.0:User"],
                userName: user.email,
                name: {
                    familyName: user.firstName,
                    givenName: user.lastName
                },
                displayName: user.firstName + " " + user.lastName,
                userType: "public",
                active: user.isActive,
                emails: [
                    {
                        value: user.email,
                        primary: true
                    }
                ],
                "urn:ietf:params:scim:schemas:extension:sap:2.0:User": {
                    targetUrl: "https://cerpass-cerp.cerpassonline.com",
                    sendMail: false, //no email to internal user
                    emailTemplateSetId: "cb2a2e60-5b6c-4055-b588-560c0fc6cc92"
                },
                roles: [
                    {
                        value: user.role,
                        type: "External Users"
                    }
                ]
            };
            let retries = 0;
            while (retries < 3) {
                try {
                    const response = await axios.post(url, payload, {
                        headers: {
                            "Content-Type": CONTENTTYPES.IAS_CONTENTTYPE
                        }
                    });
                    return response?.data;
                } catch (error) {
                    const e = error as MyError;

                    if (e?.code === "ECONNRESET") retries++;
                    else throw error;
                }
            }
        } catch (error) {
            const e = error as MyError;
            logger.error(e?.message);
            throw error;
        }
    }
}
