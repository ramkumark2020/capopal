import { Application } from "express";
import rateLimit from "express-rate-limit";
export abstract class RateLimiter {
    public static async init(app: Application) {
        // 100 requests per minute (per IP by default)
        const minuteLimiter = rateLimit({
            windowMs: 60 * 1000, // 1 minute
            max: 100, // limit each IP to 200 requests per windowMs
            message: "Too many requests from this IP, please try again after a minute.",
            standardHeaders: true, // Return rate limit info in headers
            legacyHeaders: false
        });
        // 1000 requests per hour (per IP by default)
        const hourLimiter = rateLimit({
            windowMs: 60 * 60 * 1000, // 1 hour
            max: 1000, // limit each IP to 1000 requests per windowMs
            message: "Too many requests from this IP, please try again after an hour.",
            standardHeaders: true,
            legacyHeaders: false
        });
        // Apply both limiters globally
        app.use(minuteLimiter);
        app.use(hourLimiter);
    }
}
