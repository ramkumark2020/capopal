import xsenv from "@sap/xsenv";
import axios, { AxiosInstance } from "axios";
import logger from "cf-nodejs-logging-support";
import { autoInjectable, container } from "tsyringe";
import { HTTPMETHOD, JOBSCHEDULER } from "../literals/constants";
import SystemService from "../services/system-service";
import BTPUtils from "../utils/btp.util";

@autoInjectable()
export class JobSchedulingService {
    systemService: SystemService = container.resolve(SystemService);

    /**
     * Schedules jobs on application start.
     */
    public async scheduleJobsOnAppStart() {
        if (!(await this.getJobByName(JOBSCHEDULER.DAILY_JOB_NAME))) await this.createRecurringDailyJob();
    }

    /**
     * Creates a recurring daily job.
     * @returns A promise that resolves to the job response or undefined if an error occurs.
     */
    public async createRecurringDailyJob(): Promise<JobResponse | undefined> {
        try {
            const actionURL = `${this.systemService.getCAPServiceURL()}/odata/v4/inbound-integration-service/triggerDailyJob()`;
            const date = new Date();
            //I want today's date in "YYYY-MM-DD" format
            const today = date.toISOString().split("T")[0];

            const payload = {
                name: JOBSCHEDULER.DAILY_JOB_NAME,
                description: "Daily job to handle tasks",
                active: true,
                action: actionURL,
                httpMethod: HTTPMETHOD.GET,
                schedules: [
                    {
                        description: JOBSCHEDULER.DAILY_JOB_NAME,
                        type: JOBSCHEDULER.RECURRING_TYPE,
                        repeatAt: JOBSCHEDULER.DAILY_JOB_CRON,
                        startTime: {
                            date: today,
                            format: "YYYY-MM-DD"
                        },
                        active: true
                    }
                ]
            };
            const response = await (await this.getApiClient()).post("/scheduler/jobs", payload);
            return response.data;
        } catch (error) {
            this.handleError("Error creating daily job", error);
        }
    }

    /**
     * Retrieves all jobs.
     * @returns A promise that resolves to the list of all jobs or undefined if an error occurs.
     */
    public async getAllJobs(): Promise<AllJobsResponse | undefined> {
        try {
            const response = await (await this.getApiClient()).get(`/scheduler/jobs`);
            return response.data;
        } catch (error) {
            this.handleError("Error fetching all jobs", error);
        }
    }

    /**
     * Retrieves a job by its name.
     * @param jobName - The name of the job to retrieve.
     * @returns A promise that resolves to the job result or undefined if the job is not found or an error occurs.
     */
    public async getJobByName(jobName: string): Promise<JobResult | undefined> {
        try {
            const response = await (await this.getApiClient()).get(`/scheduler/jobs?name=${jobName}`);
            return response.data;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            if (error?.response?.status === 404) return undefined;
            this.handleError(`Error fetching job ${jobName}`, error);
        }
    }

    /**
     * Retrieves a job by its ID.
     * @param jobId - The ID of the job to retrieve.
     * @returns A promise that resolves to the job result or undefined if the job is not found or an error occurs.
     */
    public async getJob(jobId: string): Promise<JobResult | undefined> {
        try {
            const response = await (await this.getApiClient()).get(`/scheduler/jobs/${jobId}`);
            return response.data;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (error: any) {
            if (error?.response?.status === 404) return undefined;
            this.handleError(`Error fetching job ${jobId}`, error);
        }
    }

    /**
     * Deletes a job by its ID.
     * @param jobId - The ID of the job to delete.
     */
    public async deleteJob(jobId: string) {
        try {
            await (await this.getApiClient()).delete(`/scheduler/jobs/${jobId}`);
        } catch (error) {
            this.handleError("Error deleting job", error);
        }
    }

    /**
     * Retrieves the API client for job scheduler.
     * @returns A promise that resolves to the Axios instance.
     */
    private async getApiClient(): Promise<AxiosInstance> {
        const jobSchedulerCreds = xsenv.serviceCredentials({ tag: "jobscheduler" }) as {
            url: string;
            uaa: { clientid: string; clientsecret: string; url: string };
        };
        const token = await BTPUtils.getClientCredentialsToken(
            `${jobSchedulerCreds.uaa.url}/oauth/token`,
            jobSchedulerCreds.uaa.clientid,
            jobSchedulerCreds.uaa.clientsecret
        );

        return axios.create({
            baseURL: jobSchedulerCreds.url,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            }
        });
    }

    /**
     * Handles errors by logging and throwing them.
     * @param message - The error message.
     * @param error - The error object.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    private handleError(message: string, error: any) {
        logger.error(`Job Scheduler Error, ${message}`, error.response?.data || error.message);
        throw error;
    }
}

interface JobSchedule {
    active: boolean;
    startTime: string | null;
    endTime: string | null;
    description: string;
    data: string;
    cron: string;
    type: "recurring" | "one-time";
    scheduleId: string;
}

export interface JobResponse {
    name: string;
    action: string;
    active: boolean;
    httpMethod: "GET" | "POST" | "PUT" | "DELETE";
    description: string;
    startTime: string | null;
    endTime: string | null;
    signatureVersion: number;
    schedules: JobSchedule[];
    _id: number;
}

export interface JobAction {
    type: string;
    url: string;
    method?: string;
    headers?: Record<string, string>;
    body?: string;
}

export interface JobPayload {
    name: string;
    description: string;
    active: boolean;
    action: JobAction;
    schedules?: JobSchedule[];
}

interface JobResult {
    jobId: number;
    name: string;
    description: string;
    action: string;
    active: boolean;
    httpMethod: "GET" | "POST" | "PUT" | "DELETE";
    user: string | null;
    startTime: string | null;
    endTime: string | null;
    signatureVersion: number;
    jobType: string;
    subDomain: string | null;
    ansConfig: {
        onError: boolean;
        onSuccess: boolean;
    };
    createdAt: string;
    ACTIVECOUNT: number;
    INACTIVECOUNT: number;
}

export interface AllJobsResponse {
    total: number;
    results: JobResult[];
    prev_url: string | null;
    next_url: string | null;
}
