import logger from "cf-nodejs-logging-support";
export class RetryTemplate {
    // Defining the function with generic type T, which allows it to handle any type of async function
    public static async executeFuncWithRetries<T>(
        task: () => Promise<T>, // task is a function that returns a Promise of type T
        maxAttempts: number = 3, // Optional, default to 3
        delay: number = 1000 // Optional, default to 1000 milliseconds
    ): Promise<T> {
        // The function itself returns a Promise of type T
        let attempt = 0;
        while (attempt < maxAttempts) {
            try {
                return await task(); // Return the resolved value of task()
            } catch (error) {
                attempt++;
                logger.error(`Retry attempt ${attempt} failed for given task.`, error);
                if (attempt >= maxAttempts) {
                    throw new Error(`Failed after ${maxAttempts} attempts`);
                }
                await new Promise<void>((resolve) => setTimeout(resolve, delay));
            }
        }
        // In case of a very unexpected flow (should never happen)
        throw new Error("Unexpected flow: exceeded max attempts without throwing an error");
    }

    // Defining the function with a generic type T, allowing it to handle any type of async function
    public static async retryUntilNoResponseOrError<T>(
        task: () => Promise<T>, // task is a function that returns a Promise of type T
        maxAttempts: number = 3, // Optional, default to 3
        delay: number = 1000 // Optional, default to 1000 milliseconds
    ): Promise<T> {
        // The function itself returns a Promise of type T
        let attempt = 0;
        while (attempt < maxAttempts) {
            try {
                const response = await task();
                // Check for undefined, null, or empty array responses
                if (response === undefined || response === null || (Array.isArray(response) && response.length === 0)) {
                    throw new Error("No Response");
                } else {
                    return response; // Return the response if it's valid
                }
            } catch (error) {
                attempt++;
                logger.error(`Retry attempt ${attempt} failed for given task.`, error);
                if (attempt >= maxAttempts) {
                    throw new Error(`Failed after ${maxAttempts} attempts`);
                }
                await new Promise<void>((resolve) => setTimeout(resolve, delay));
            }
        }
        // In case of a very unexpected flow (should never happen)
        throw new Error("Unexpected flow: exceeded max attempts without throwing an error");
    }
}
