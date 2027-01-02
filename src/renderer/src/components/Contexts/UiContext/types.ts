export type TUIServerEvents = {
    window: "MAIN_WINDOW",
    action: "MINIMIZE" | "MAXIMIZE" | "CLOSE"
} | {
    window: "LOG_WINDOW",
    action: "MINIMIZE" | "MAXIMIZE" | "CLOSE"
}

export type TChannels = "MAIN" | "GET_SETTINGS" | "SAVE_SETTINGS" | "BOT" | "WINDOW_LOADED" | "UI" | "LICENSE" | "RECORDINGS";