import cds from "@sap/cds";
import cookieParser from "cookie-parser";
import { Application } from "express";
import morgan from "morgan";
import "reflect-metadata";
import { CSRF } from "./config/csrf";
import { HeaderSecurity } from "./config/header-security";
import { InterceptorService } from "./config/interceptor-service";
import { I18n } from "./i18n/i18n";
cds.on("bootstrap", (app: Application) => {
    // Middleware for parsing cookies
    app.use(cookieParser());
    //initialise CSRF protection
    CSRF.init(app);
    //initialise header secuirty
    HeaderSecurity.init(app);
    app.use(morgan("tiny"));
    //perform interceptor operations
    InterceptorService.init(app);
    //initialise i18n
    I18n.initialize();
});

module.exports = cds.server;
