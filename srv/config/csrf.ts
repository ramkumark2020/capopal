import logger from "cf-nodejs-logging-support";
import csrf from "csrf";
import express, { Application, NextFunction, Request, Response } from "express";
const ONE_HOUR = 60 * 60 * 1000;
export abstract class CSRF {
    public static async init(app: Application) {
        // Create a CSRF token generator
        const csrfTokens = new csrf();

        // Secret for CSRF token generation
        let currentSecret = csrfTokens.secretSync();
        let previousSecret: string = "";

        // Rotate the CSRF secret
        setInterval(() => {
            previousSecret = currentSecret;
            currentSecret = csrfTokens.secretSync();
        }, ONE_HOUR);

        // Middleware to generate and set CSRF token
        const generateCsrfToken = () => {
            return csrfTokens.create(currentSecret);
        };

        // Middleware to verify CSRF token
        const verifyCsrfToken = (req: Request, res: Response, next: NextFunction) => {
            const csrfToken = req.body?._csrf || req.headers["x-csrf-token"] || req.query?._csrf;
            if (!csrfToken) {
                return res.status(403).send("CSRF token is missing");
            }
            if (!csrfTokens.verify(currentSecret, csrfToken) && (!previousSecret || !csrfTokens.verify(previousSecret, csrfToken))) {
                return res.status(403).send("Ensure x-csrf-token header is present with valid token");
            }
            return next();
        };

        const parseForm = express.urlencoded({ extended: false });
        //Head method to generate CSRF tokens
        app.head("*", (req: Request, res: Response, next: NextFunction) => {
            const tokenHeader = req?.headers["x-csrf-token"] as string;
            if (tokenHeader?.toLowerCase() !== "fetch") next();
            try {
                res.set({
                    "X-CSRF-Token": generateCsrfToken(),
                    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate"
                }).send();
            } catch (error) {
                logger.error("Error generating CSRF token", error);
                res.status(500).send("An error occurred generating CSRF token");
            }
        });
        //Require CSRF tokens on following methods
        app.post("*", parseForm, (req: Request, res: Response, next: NextFunction) => {
            verifyCsrfToken(req, res, next);
        });
        app.put("*", parseForm, (req: Request, res: Response, next: NextFunction) => {
            verifyCsrfToken(req, res, next);
        });
        app.patch("*", parseForm, (req: Request, res: Response, next: NextFunction) => {
            verifyCsrfToken(req, res, next);
        });
        app.delete("*", parseForm, (req: Request, res: Response, next: NextFunction) => {
            verifyCsrfToken(req, res, next);
        });
    }
}
