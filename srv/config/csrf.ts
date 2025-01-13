import csrf from "csurf";
import express, { Application, NextFunction, Request, Response } from "express";
export abstract class CSRF {
    public static async init(app: Application) {
        const csrfProtection = csrf({ cookie: true });
        const parseForm = express.urlencoded({ extended: false });
        app.head("/odata/*", csrfProtection, (req: Request, res: Response) => {
            res.set({
                "X-CSRF-Token": req.csrfToken(),
                "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate"
            }).send();
        });

        app.post("*", parseForm, csrfProtection, (_req: Request, _res: Response, next: NextFunction) => next());
        app.put("*", parseForm, csrfProtection, (_req: Request, _res: Response, next: NextFunction) => next());
        app.patch("*", parseForm, csrfProtection, (_req: Request, _res: Response, next: NextFunction) => next());
        app.delete("*", parseForm, csrfProtection, (_req: Request, _res: Response, next: NextFunction) => next());

        app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
            if (err.code !== "EBADCSRFTOKEN") return next(err);
            res.status(403).set("X-CSRF-Token", "required").send("CSRF token is required");
        });
    }
}
