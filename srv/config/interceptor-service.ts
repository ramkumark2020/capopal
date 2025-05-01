import { Application, NextFunction, Request, Response } from "express";
import { InterceptorHelperService } from "../services/interceptor-helper-service";
import Utils from "../utils/util";
import { container } from "tsyringe";
export abstract class InterceptorService {
    public static readonly intercepterHelper: InterceptorHelperService = container.resolve(InterceptorHelperService);
    public static async init(app: Application) {
        app.use("/", async (req: Request, res: Response, next: NextFunction) => {
            return next();
        });
        app.use("*/vendor-portal", async (req, res, next) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const jwt: any = Utils.getJWTFromRequest(req);
            if (!jwt) return next();
            if (!jwt.email) return next(); //possibly client ID access
            const isUserExist = await this.intercepterHelper.performLoggedInUserCheck(jwt);
            if (!isUserExist) return res.status(401).send("Unauthorized");
            return next();
        });
    }
}
