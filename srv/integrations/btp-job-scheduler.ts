import xsenv from "@sap/xsenv";
import axios, { AxiosInstance } from "axios";
import logger from "cf-nodejs-logging-support";
import BTPUtils from "srv/utils/btp.util";
import { autoInjectable, container } from "tsyringe";
import { HTTPMETHOD, JOBSCHEDULER } from "../literals/constants";
import SystemService from "../services/system-service";

@autoInjectable()
export class JobSchedulingService {
    systemService: SystemService = container.resolve(SystemService);

    public async scheduleJobsOnAppStart() {
        if (!(await this.getJobByName(JOBSCHEDULER.DAILY_JOB_NAME))) await this.createRecurringDailyJob();
    }

    public async createRecurringDailyJob(): Promise<JobResponse | undefined> {
        try {
            const actionURL = `${this.systemService.getCAPServiceURL()}/odata/v4/inbound-integration-service/triggerDailyJob()`;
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
                        repeatAt: JOBSCHEDULER.DAILY_JOB_CRON
                    }
                ]
            };
            const response = await (await this.getApiClient()).post("/scheduler/jobs", payload);
            return response.data;
        } catch (error) {
            this.handleError("Error creating daily job", error);
        }
    }

    public async getAllJobs(): Promise<AllJobsResponse | undefined> {
        try {
            const response = await (await this.getApiClient()).get(`/scheduler/jobs`);
            return response.data;
        } catch (error) {
            this.handleError("Error fetching all jobs", error);
        }
    }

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

    public async deleteJob(jobId: string) {
        try {
            await (await this.getApiClient()).delete(`/scheduler/jobs/${jobId}`);
        } catch (error) {
            this.handleError("Error deleting job", error);
        }
    }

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
