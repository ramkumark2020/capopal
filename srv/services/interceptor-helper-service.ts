import { autoInjectable, container } from "tsyringe";
import { UserHelperService } from "./user-helper-service";
@autoInjectable()
export class InterceptorHelperService {
    userService: UserHelperService = container.resolve(UserHelperService);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    public async performLoggedInUserCheck(jwt: any) {
        const sLoggedInUserID = jwt.email;
        return await this.userService.checkVendorUserExist(sLoggedInUserID);
    }
}
