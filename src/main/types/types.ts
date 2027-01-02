import { DiskSpace } from "check-disk-space"

export type TCondition = "IDLE" | "RUNNING" | "STOPPED" | "STARTING" | "SCHEDULED";

export type TBotClientEvents = {
    type: "CONDITION",
    payload: TCondition
} | {
    type: "LOG",
    payload: {
        level: 'error' | 'warn' | 'info' | 'verbose' | 'debug' | 'silly' | 'table'
        message: string,
        params: any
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
        statValue: number | string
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
    type: "INIT_DATA"
    payload: {
        dataType: "BOT_VERSION"
        dataValue: number | string
    } | {
        dataType: "DISK_SPACE"
        dataValue: DiskSpace
    } | {
        dataType: "DEVICE_ID"
        dataValue: string
    }
}

export type TBotServerEvents = "START" | "STOP" | "CLEAR_DB"

export type TUIServerEvents = {
    window: "MAIN_WINDOW",
    action: "MINIMIZE" | "MAXIMIZE" | "CLOSE"
} | {
    window: "LOG_WINDOW",
    action: "MINIMIZE" | "MAXIMIZE" | "CLOSE"
}

export type TChannels = "MAIN" | "GET_SETTINGS" | "SAVE_SETTINGS" | "BOT" | "WINDOW_LOADED" | "UI" | "INIT_DATA" | "LICENSE" | "RECORDINGS";

export type TSettingsType = "PROXIES" | "DESKTOP_UA" | "MOBILE_UA" | "SCREEN_RESOLUTION" | "WEBSITES" | "KEYWORDS" | "BOT_SETTINGS";

export interface IClickStats {
    campaignId: string
    id?: number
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

export type TMainServerEvents = {
    type: "LICENSE_VALIDATED",
    payload: { 
        licenseKey: string,
    }
} 