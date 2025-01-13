import csrf from "csrf";
import express, { Application, NextFunction, Request, Response } from "express";
export abstract class CSRF {
    public static async init(app: Application) {
        // Create a CSRF token generator
        const csrfTokens = new csrf();

        // Secret for CSRF token generation
        const csrfSecret = csrfTokens.secretSync();

        // Middleware to generate and set CSRF token
        const generateCsrfToken = () => {
            return csrfTokens.create(csrfSecret);
        };

        // Middleware to verify CSRF token
        const verifyCsrfToken = (req: Request, res: Response, next: NextFunction) => {
            const csrfToken = req.body?._csrf || req.headers["x-csrf-token"] || req.query?._csrf;

            if (!csrfToken || !csrfTokens.verify(csrfSecret, csrfToken)) {
                return res.status(403).send("Invalid CSRF token. Ensure x-csrf-token header is present with valid token.");
            }
            next();
        };

        const parseForm = express.urlencoded({ extended: false });
        //Head method to generate CSRF tokens
        app.head("/odata/*", (req: Request, res: Response, next: NextFunction) => {
            const tokenHeader = req?.headers["x-csrf-token"] as string;
            if (tokenHeader?.toLowerCase() !== "fetch") next();
            try {
                res.set({
                    "X-CSRF-Token": generateCsrfToken(),
                    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate"
                }).send();
            } catch (error) {
                res.status(500).send("An error occurred generating CSRF token");
            }
        });
        //Require CSRF tokens on following methods
        app.post("*", parseForm, verifyCsrfToken, (_req: Request, _res: Response, next: NextFunction) => next());
        app.put("*", parseForm, verifyCsrfToken, (_req: Request, _res: Response, next: NextFunction) => next());
        app.patch("*", parseForm, verifyCsrfToken, (_req: Request, _res: Response, next: NextFunction) => next());
        app.delete("*", parseForm, verifyCsrfToken, (_req: Request, _res: Response, next: NextFunction) => next());
    }
}
