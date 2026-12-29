// import { mobileUserAgents, desktopUserAgents, screenResolutions } from './hardCodedLists';
import { TSettingsType } from '../types/types';
import { IBotSettings, IProxy } from './types';
import mainSettings from 'electron-settings';

export const getWebsites = async () => (await mainSettings.get('WEBSITES') as Array<{
  id: string;
  websiteNo: number;
  website: string;
  enabled: boolean;
}>)

export const initiateConfigurations = async () => {

  const getMainSetting = async (settingType: TSettingsType) => await mainSettings.get(settingType)

  const BOT_SETTINGS: IBotSettings = await getMainSetting('BOT_SETTINGS') as any;

  // const TARGET_WEBSITES = [
  //   "wix.com",
  //   "thinkwithgoogle.com",
  //   "coursera.org",
  //   "udemy.com",
  //   "softwarekeep.com/",
  //   "mychoicesoftware.com/",
  //   "amazon.com",
  //   "amazon.co.uk",
  //   "zappos.com",
  //   "nike.com",
  //   "seoprohub.com",
  //   "seoberg.com",
  //   "jemsu.com",
  //   "bigleap.com",
  //   "seovalley.com",
  //   "semrush.com",
  //   "fiverr.com",
  //   "mainstreethost.com",
  //   "codeless.io",
  //   "clapcreative.com",
  //   "semrush.com",
  //   "spyfu.com",
  //   "botify.com",
  //   "pk.blendedsearch.com",
  //   "pk.shopwebly.com",
  //   "homedepot.com"
  // ]

  const MOBILE_UAs: string[] = (await getMainSetting('MOBILE_UA') as Array<{
    id: string;
    mobileUANo: number;
    mobileUA: string;
    enabled: boolean;
  }>).filter(ua => ua.enabled).map(ua => ua.mobileUA);

  if (MOBILE_UAs.length === 0) throw new Error('Mobile User Agents are not configured or enabled');

  const DESKTOP_UAs: string[] = (await getMainSetting('DESKTOP_UA') as Array<{
    id: string;
    desktopUANo: number;
    desktopUA: string;
    enabled: boolean;
  }>).filter(ua => ua.enabled).map(ua => ua.desktopUA);

  if (DESKTOP_UAs.length === 0) throw new Error('Desktop User Agents are not configured or enabled');

  const SCREEN_RESOLUTIONS:string[] = (await getMainSetting('SCREEN_RESOLUTION') as Array<{
    id: string;
    screenResolutionNo: number;
    screenResolution: string;
    enabled: boolean;
  }>).filter(resolution => resolution.enabled).map(resolution => resolution.screenResolution);

  if (SCREEN_RESOLUTIONS.length === 0) throw new Error('Screen Resolutions are not configured or enabled');

  const KEYWORDS:string[] = (await getMainSetting('KEYWORDS') as Array<{
    id: string;
    keywordNo: number;
    keyword: string;
    enabled: boolean;
  }>).filter(kw => kw.enabled).map(kw => kw.keyword);

  if (KEYWORDS.length === 0) throw new Error('Keywords are not configured or enabled');

  const WEBSITES: string[] = (await getWebsites()).filter(website => website.enabled).map(website => website.website);

  if (!BOT_SETTINGS.targetAllWebsites && WEBSITES.length === 0) throw new Error('Websites are not configured or enabled');

  const PROXIES: IProxy[] = (await getMainSetting('PROXIES') as Array<{
    proxyNo: number,
    id: string,
    type: 'http' | 'https' | 'socks',
    host: string,
    port: number,
    username: string,
    password: string,
    private: boolean,
    enabled: boolean
  }>).filter(proxy => proxy.enabled).map(proxy => {
    return {
      type: proxy.type,
      host: proxy.host,
      port: proxy.port,
      username: proxy.username,
      password: proxy.password,
    }
  });

  if (PROXIES.length === 0) throw new Error('Proxies are not configured or enabled');
  
  // const PROXY: IProxy = {
  //   type: 'http',
  //   ip: "proxy.iproyal.com",
  //   port: 12323,
  //   username: "gmat",
  //   password: "Az36987_country-gb"
  // }

  const GOOGLE_URL = BOT_SETTINGS.searchEngine;
  const _2CAPTCHA_API_KEY = BOT_SETTINGS._2captchaApiKey;
  const IS_MOBILE = BOT_SETTINGS.mobileMode;
  const IS_IMAGES_DISABLED = BOT_SETTINGS.disableImages;
  const IS_KEYWORDS_SEQUENTIAL = BOT_SETTINGS.keywordSequence;
  const NUMBER_OF_ROUNDS = BOT_SETTINGS.noOfRound;
  const PROXY_MODE: "None" | "Public" | "Private" = "Public"
  const IS_INCOGNITO_MODE = BOT_SETTINGS.incognitoMode;
  const IS_CONVERT_TO_ENGLISH = BOT_SETTINGS.convertToEnglish;
  const IS_SHOPPING_ADS = BOT_SETTINGS.shoppingAds;
  const IS_2CAPTCHA_BUILT_IN = BOT_SETTINGS._2captchaBuiltIn;

  if(IS_MOBILE === undefined || IS_MOBILE === null) {
    throw new Error('Mobile Mode is not configured. Please toggle it atleast once in settings menu.')
  }

  if(IS_IMAGES_DISABLED === undefined || IS_IMAGES_DISABLED === null) {
    throw new Error('Disable Images is not configured. Please toggle it atleast once in settings menu.')
  }

  if(IS_KEYWORDS_SEQUENTIAL === undefined || IS_KEYWORDS_SEQUENTIAL === null) {
    throw new Error('Keyword Sequence is not configured. Please toggle it atleast once in settings menu.')
  }

  if(NUMBER_OF_ROUNDS === undefined || NUMBER_OF_ROUNDS === null) {
    throw new Error('No. of Rounds is not configured. Please toggle it atleast once in settings menu.')
  }

  if(IS_INCOGNITO_MODE === undefined || IS_INCOGNITO_MODE === null) {
    throw new Error('Incognito Mode is not configured. Please toggle it atleast once in settings menu.')
  }

  if(IS_CONVERT_TO_ENGLISH === undefined || IS_CONVERT_TO_ENGLISH === null) {
    throw new Error('Convert To English is not configured. Please toggle it atleast once in settings menu.')
  }

  if(IS_SHOPPING_ADS === undefined || IS_SHOPPING_ADS === null) {
    throw new Error('Shopping Ads is not configured. Please toggle it atleast once in settings menu.')
  }

  if(IS_2CAPTCHA_BUILT_IN === undefined || IS_2CAPTCHA_BUILT_IN === null) {
    throw new Error('2Captcha Built In is not configured. Please toggle it atleast once in settings menu.')
  }

  return {
    WEBSITES,
    KEYWORDS,
    MOBILE_UAs,
    DESKTOP_UAs,
    SCREEN_RESOLUTIONS,
    GOOGLE_URL,
    _2CAPTCHA_API_KEY,
    PROXIES,
    PROXY_MODE,
    IS_INCOGNITO_MODE,
    IS_CONVERT_TO_ENGLISH,
    IS_MOBILE,
    IS_IMAGES_DISABLED,
    IS_KEYWORDS_SEQUENTIAL,
    NUMBER_OF_ROUNDS,
    BOT_SETTINGS
  }
}