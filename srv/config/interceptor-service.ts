import { NextFunction, Request, Response } from "express";

export abstract class InterceptorService {
  public static async init(app: any) {
    app.use("/", async (req: Request, res: Response, next: () => NextFunction) => {
      // write any interceptor logic here
      return next();
    });
  }
}
