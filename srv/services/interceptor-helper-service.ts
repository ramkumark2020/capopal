import { autoInjectable, container } from "tsyringe";
import { UserManagementHelperService } from "./user-management-service";
@autoInjectable()
export class InterceptorHelperService {
    userService: UserManagementHelperService = container.resolve(UserManagementHelperService);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async performLoggedInUserCheck(jwt: any) {
        const sLoggedInUserID = jwt.email;
        return await this.userService.checkVendorUserExist(sLoggedInUserID);
    }
}
