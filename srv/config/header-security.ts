import cors from "cors";
import { Application } from "express";
import helmet from "helmet";
export abstract class HeaderSecurity {
    public static async init(app: Application) {
        app.use(
            helmet({
                contentSecurityPolicy: {
                    directives: {
                        ...helmet.contentSecurityPolicy.getDefaultDirectives()
                    }
                }
            })
        );
        //allow method get, delete, POST, PUT, HEAD, OptionS , PATCH
        //TODO add CORS origins
        app.use(
            cors({
                methods: ["GET", "POST", "PUT", "PATCH", "OPTIONS", "DELETE", "HEAD"]
            })
        );
    }
}
