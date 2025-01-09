import cors from "cors";
import { Application } from "express";
import helmet from "helmet";
export abstract class HeaderSecurity {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public static async init(app: Application) {
    app.use(helmet());
    //allow method get, delete, POST, PUT, HEAD, OptionS , PATCH
    //TODO add CORS origins
    app.use(
      cors({
        methods: ["GET", "POST", "PUT", "PATCH", "OPTIONS", "DELETE", "HEAD"],
      })
    );
  }
}
