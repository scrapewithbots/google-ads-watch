import { searchEnginesList, keywordSequenceList, proxyModesList } from './lists'


export interface IUserAgent {
    userAgent: string,
    isMobile: boolean
}

export interface IProxy {
    type: 'http' | 'https' | 'socks',
    host: string,
    port: number,
    username?: string,
    password?: string
}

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

export interface IConfig {
    WEBSITES: string[],
    KEYWORDS: string[];
    MOBILE_UAs: string[];
    DESKTOP_UAs: string[];
    SCREEN_RESOLUTIONS: string[];
    GOOGLE_URL: string;
    _2CAPTCHA_API_KEY: string;
    PROXIES: IProxy[];
    //PROXY_MODE: "Public" | "Private" | "None";
    IS_INCOGNITO_MODE: boolean;
    IS_CONVERT_TO_ENGLISH: boolean;
    IS_MOBILE: boolean;
    IS_IMAGES_DISABLED: boolean;
    BOT_SETTINGS: IBotSettings;
  }