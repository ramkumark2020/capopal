/* eslint-disable @typescript-eslint/no-explicit-any */

import logger from "cf-nodejs-logging-support";
import { I18n } from "../i18n/i18n";
import { BaseException } from "./custom-exceptions";
export abstract class GenericErrorHandler {
    public static async handleError(error: any, req?: any) {
        if (error && req && error instanceof BaseException) {
            //the actual error is being thrown to FE. Need to enhance to return generic error. Probably, all erros are matching with BaseException check.
            return req.error(error.httpErrorCode, error.message);
        }
        const sHTTPErrorCode = error?.response?.status || 500;
        let sHTTPErrorMsg =
            error?.response?.data?.error?.message?.value ||
            error?.response?.statusText ||
            error?.cause?.message ||
            (await I18n.getTextfromi18n("UNEXPECTED_ERROR"));
        const sLogErrorCode = error?.code || sHTTPErrorCode;
        let sLogErrorMsg = error?.message;
        if (sLogErrorMsg) sHTTPErrorMsg = sLogErrorMsg;
        else sLogErrorMsg = sHTTPErrorMsg;
        logger.error(`Error Code: ${sLogErrorCode}, Error Message: ${sLogErrorMsg}`, error);

        if (req) return req.error(sHTTPErrorCode, sHTTPErrorMsg);
    }
}
