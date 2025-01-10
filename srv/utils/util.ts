import moment from "moment";

export class Utils {
    /**
     * Generate a random UUID (Version 4)
     */
    static generateUUID(): string {
        return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
            const random = (Math.random() * 16) | 0;
            const value = char === "x" ? random : (random & 0x3) | 0x8;
            return value.toString(16);
        });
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
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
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
     * Debounce a function (delay its execution)
     * @param func - Function to debounce
     * @param wait - Delay in milliseconds
     */
    static debounce<T extends (...args: any[]) => void>(func: T, wait: number): (...args: Parameters<T>) => void {
        let timeout: NodeJS.Timeout;
        return (...args: Parameters<T>) => {
            clearTimeout(timeout);
            timeout = setTimeout(() => func(...args), wait);
        };
    }

    /**
     * Throttle a function (limit its execution frequency)
     * @param func - Function to throttle
     * @param limit - Time limit in milliseconds
     */
    static throttle<T extends (...args: any[]) => void>(func: T, limit: number): (...args: Parameters<T>) => void {
        let lastCall = 0;
        return (...args: Parameters<T>) => {
            const now = Date.now();
            if (now - lastCall >= limit) {
                lastCall = now;
                func(...args);
            }
        };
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
     * Generate a random integer within a range
     * @param min - Minimum value (inclusive)
     * @param max - Maximum value (inclusive)
     */
    static getRandomInt(min: number, max: number): number {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
}
