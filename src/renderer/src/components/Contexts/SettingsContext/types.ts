import { searchEnginesList, keywordSequenceList, proxyModesList } from './lists'

export interface IBotSettings {
    noOfRound: number,
    minSeconds: number,
    maxSeconds: number,
    keywordSequence: typeof keywordSequenceList[number],
    proxyMode: typeof proxyModesList[number],
    searchEngine: typeof searchEnginesList[number],
    convertToEnglish: boolean,
    mobileMode: boolean,
    shoppingAds: boolean,
    disableImages: boolean,
    incognitoMode: boolean,
    _2captchaApiKey: string,
    _2captchaBuiltIn: boolean,
    browserInfoScreenEnabled: boolean,
    serpScrollingEnabled: boolean,
    browserBotDetectionEnabled: boolean,
    browserBotDetectionPages: string,
    targetAllWebsites: boolean,
    browserEngine?: "chrome" | "camoufox",
    markAd?: boolean,
    solveCaptchaWithWhisper?: boolean,
    browserScanCheck?: boolean,
    cooldownMinSeconds?: number,
    cooldownMaxSeconds?: number,
    maxClicksPerRound?: number
   // hmaLocation: typeof hmaLocationsList[number],
   // refreshHmaIP: boolean,
}

export type TProxyRow = {
    id: string,
    type: 'http' | 'https' | 'socks',
    host: string,
    port: number,
    private: boolean,
    username: string | null,
    password: string | null
    enabled: boolean,
}

export type TSettingsType = "PROXIES" | "DESKTOP_UA" | "MOBILE_UA" | "SCREEN_RESOLUTION" | "WEBSITES" | "KEYWORDS" | "BOT_SETTINGS";
