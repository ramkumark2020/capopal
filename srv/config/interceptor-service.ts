import { Application, NextFunction, Request, Response } from "express";

export abstract class InterceptorService {
    public static async init(app: Application) {
        app.use("/", async (_req: Request, _res: Response, next: NextFunction) => {
            // write any interceptor logic here
            //TODO - Implemente payload sanitization
            return next();
        });
    }
}
