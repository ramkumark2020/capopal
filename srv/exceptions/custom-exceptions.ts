/* eslint-disable @typescript-eslint/no-explicit-any */

export abstract class BaseException extends Error {
    httpErrorCode: number;
    constructor(message: string, httpErrorCode: number) {
        super(message);
        Object.setPrototypeOf(this, GeneralHTTPException.prototype);
        this.httpErrorCode = httpErrorCode;
    }
}

export class GeneralHTTPException extends BaseException {}

export class SAPServiceException extends BaseException {
    cause: any;
    constructor(message: string, httpErrorCode: number, cause: any) {
        super(message, httpErrorCode);
        this.cause = cause;
    }
}
