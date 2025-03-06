import cors from "cors";
import { Application } from "express";
import helmet from "helmet";
export abstract class HeaderSecurity {
    public static async init(app: Application) {
        const allowedOrigins = process?.env?.CORS_ORIGINS ? JSON.parse(process?.env?.CORS_ORIGINS) : [];
        // Set security headers
        app.use(
            helmet({
                contentSecurityPolicy: {
                    directives: {
                        ...helmet.contentSecurityPolicy.getDefaultDirectives()
                    }
                }
            })
        );
        // Enable CORS
        app.use(
            cors({
                origin: allowedOrigins,
                methods: ["GET", "POST", "PUT", "PATCH", "OPTIONS", "DELETE", "HEAD"]
            })
        );
    }
}
