import cov2ap from "@cap-js-community/odata-v2-adapter";
import cds from "@sap/cds";
import cookieParser from "cookie-parser";
import { Application } from "express";
import morgan from "morgan";
import "reflect-metadata";
import { container } from "tsyringe";
import { CSRF } from "./config/csrf";
import { HeaderSecurity } from "./config/header-security";
import { InterceptorService } from "./config/interceptor-service";
import { I18n } from "./i18n/i18n";
import { JobSchedulingService } from "./integrations/btp-job-scheduler";
import { RateLimiter } from "./config/rate-limiter";
const jobSchedulingService: JobSchedulingService = container.resolve(JobSchedulingService);

cds.on("bootstrap", (app: Application) => {
    // app.use(multer().any());
    // Middleware for parsing cookies
    app.use(cookieParser());
    //initialise CSRF protection
    CSRF.init(app);
    //initialise header secuirty
    HeaderSecurity.init(app);
    app.use(morgan("tiny"));
    //perform interceptor operations
    InterceptorService.init(app);
    //Perform rate limiting operations
    RateLimiter.init(app);
    //initialise i18n
    I18n.initialize();
    //odata v2 support
    app.use(cov2ap({ path: "v2" }));
    //perform bootstrap operations
    setTimeout(() => {
        jobSchedulingService.scheduleJobsOnAppStart();
    }, 5000);
});

module.exports = cds.server;
