import { utils } from "@sap/cds";
import moment from "moment";
import { jwtDecode } from "jwt-decode";
export default class Utils {
    /**
     * Generate a random UUID (Version 4)
     */
    static generateUUID(): string {
        return utils.uuid();
    }

    /**
     * Deep clone an object
     * @param obj - Object to clone
     */
    static deepClone<T>(obj: T): T {
        return JSON.parse(JSON.stringify(obj));
    }

    /**
     * Check if a value is empty (null, undefined, empty string, or empty array)
     * @param value - Value to check
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    static isEmpty(value: any): boolean {
        return (
            value === null ||
            value === undefined ||
            (typeof value === "string" && value.trim() === "") ||
            (Array.isArray(value) && value.length === 0) ||
            (typeof value === "object" && value && Object.keys(value).length === 0)
        );
    }

    /**
     * Validate if a string is a valid email
     * @param email - Email to validate
     */
    static isValidEmail(email: string): boolean {
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        return emailRegex.test(email);
    }

    /**
     * Format a given date string
     * @param date - Date to format
     * @param format - Desired date format (default: 'YYYY-MM-DD')
     */
    static formatDate(date: string | Date, format: string = "YYYY-MM-DD"): string {
        return moment(date).format(format);
    }

    /**
     * Parse and format OData date string to standard date format
     * OData date format: /Date(1661193600000)/
     * @param odataDate - OData date string
     * @param format - Desired date format (default: 'YYYY-MM-DD')
     */
    static parseODataDate(odataDate: string, format: string = "YYYY-MM-DD"): string {
        if (!odataDate.startsWith("/Date(") || !odataDate.endsWith(")/")) {
            throw new Error("Invalid OData date format");
        }
        const timestamp = parseInt(odataDate.slice(6, -2), 10);
        if (isNaN(timestamp)) {
            throw new Error("Invalid timestamp in OData date");
        }
        return moment(timestamp).format(format);
    }

    /**
     * Get the difference between two dates in a specified unit
     * @param date1 - Start date
     * @param date2 - End date
     * @param unit - Unit of time ('days', 'months', 'years', etc.)
     */
    static getDateDifference(date1: string | Date, date2: string | Date, unit: moment.unitOfTime.Diff = "days"): number {
        return moment(date2).diff(moment(date1), unit);
    }

    /**
     * Add or subtract time from a date
     * @param date - Base date
     * @param amount - Amount of time to add/subtract
     * @param unit - Unit of time ('days', 'months', 'years', etc.)
     * @param format - Desired output format (default: 'YYYY-MM-DD')
     */
    static modifyDate(date: string | Date, amount: number, unit: moment.unitOfTime.DurationConstructor, format: string = "YYYY-MM-DD"): string {
        return moment(date).add(amount, unit).format(format);
    }

    /**
     * Check if a date is valid
     * @param date - Date string to validate
     * @param format - Format to validate against (optional)
     */
    static isValidDate(date: string, format?: string): boolean {
        return format ? moment(date, format, true).isValid() : moment(date).isValid();
    }

    /**
     * Capitalize the first letter of a string
     * @param str - String to capitalize
     */
    static capitalize(str: string): string {
        if (!str) return "";
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    /**
     * Remove duplicates from an array
     * @param arr - Array with potential duplicates
     */
    static removeDuplicates<T>(arr: T[]): T[] {
        return Array.from(new Set(arr));
    }

    /**
     * Extracts JWT token from HTTP request
     * @param {Object} req - HTTP request
     * @returns {Object} - JWT Token object
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    /**
     * Extracts JWT token from HTTP request
     * @param req - HTTP request
     * @returns JWT Token object or null if no authorization header is present
     */
    static getJWTFromRequest(req: { headers: { authorization?: string } }): object | null {
        const sAuthHeader = req.headers.authorization;
        if (!sAuthHeader) return null;
        return jwtDecode(sAuthHeader);
    }
}
