import cds from "@sap/cds";

import { Application } from "express";
import morgan from "morgan";
import { HeaderSecurity } from "./config/header-security";
import { InterceptorService } from "./config/interceptor-service";
import { I18n } from "./i18n/i18n";
cds.on("bootstrap", (app: Application) => {
  //initialise i18n
  I18n.initialize();
  //initialise header secuirty
  HeaderSecurity.init(app);
  app.use(morgan("tiny"));

  //   if (process.env.ENV_TYPE !== "production") {
  //     import("cds-swagger-ui-express").then((cds_swagger: any) => {
  //       app.use(cds_swagger.default());
  //     });
  //   }

  //perform interceptor operations
  InterceptorService.init(app);
});

module.exports = cds.server;
