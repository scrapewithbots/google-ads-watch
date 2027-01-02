import { DiskSpace } from "check-disk-space"

export type TCondition = "IDLE" | "RUNNING" | "STOPPED" | "STARTING" | "SCHEDULED";

export type TBotClientEvents = {
    type: "CONDITION",
    payload: TCondition
} | {
    type: "LOG",
    payload: {
        level: 'error' | 'warn' | 'info' | 'verbose' | 'debug' | 'silly' | 'table',
        message: string,
        params: any[]
    }
} | {
    type: "WAITING",
    payload: {
        seconds: number | string,
    }
} | {
    type: "STATISTICS",
    payload: {
        statType: "BOT_RUNNING_TIME" | "PROXY" | "ROUND_NO" | "KEYWORD" | "USER_AGENT" | "SCREEN_RESOLUTION" | "CAMPAIGN_ID" | "TOTAL_ROUNDS"
        statValue: string
    }
} | {
    type: "CLICK_STATS",
    payload: {
        clickStats: IClickStats[]
    }
} | {
    type: "LICENSE_STATUS",
    payload: {
        valid: boolean,
        message?: string,
        response?: any
    }
} | {
    type: "INIT_DATA",
    payload: {
        dataType: "BOT_VERSION"
        dataValue: number
    } | {
        dataType: "DISK_SPACE"
        dataValue: DiskSpace
    } | {
        dataType: "DEVICE_ID"
        dataValue: string
    }
}

export interface IClickStats {
    id?: number
    campaignId?: string
    roundNo: number
    website: string
    keyword: string
    clicked: boolean
    proxy: string
    userAgent: string
    screenResolution: string
    isProductAds: boolean
    error: string
    date: Date
    createdAt?: Date
    updatedAt?: Date
}

export type TBotServerEvents = "START" | "STOP" | "CLEAR_DB"

export type TChannels = "toMain" | "GET_SETTINGS" | "SAVE_SETTINGS" | "BOT";

