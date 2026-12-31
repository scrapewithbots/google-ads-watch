import { Page } from 'puppeteer';
import * as http from 'http';
import { FingerprintGenerator } from 'fingerprint-generator';
import { FingerprintInjector } from 'fingerprint-injector';
import { IProxy, IBotSettings } from './types';

export interface IProxyGeo {
    status?: string;
    query?: string;
    country?: string;
    countryCode?: string;
    timezone?: string;
    city?: string;
    isp?: string;
}

const proxyHttpGet = (proxy: IProxy, url: string, timeoutMs = 8000): Promise<string> => {
    return new Promise((resolve, reject) => {
        const target = new URL(url);
        const headers: Record<string, string> = {
            Host: target.host,
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
            Accept: 'application/json',
        };
        if (proxy.username) {
            headers['Proxy-Authorization'] = 'Basic ' + Buffer.from(`${proxy.username}:${proxy.password || ''}`).toString('base64');
        }
        const req = http.request({
            host: proxy.host,
            port: proxy.port,
            method: 'GET',
            path: url,
            headers,
            timeout: timeoutMs,
        }, (res) => {
            let data = '';
            res.setEncoding('utf8');
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => resolve(data));
        });
        req.on('timeout', () => req.destroy(new Error('proxy geo lookup timeout')));
        req.on('error', reject);
        req.end();
    });
};

export const lookupProxyGeo = async (proxy: IProxy | undefined): Promise<IProxyGeo | null> => {
    if (!proxy) return null;
    try {
        const text = await proxyHttpGet(proxy, 'http://ip-api.com/json/?fields=status,query,country,countryCode,timezone,city,isp');
        const json = JSON.parse(text);
        if (json && json.status === 'success') return json as IProxyGeo;
    } catch (error) {
        console.error('Proxy geo lookup failed:', error);
    }
    return null;
};

export const buildSessionProxy = (proxy: IProxy, sessionId: string): IProxy => {
    const username = proxy.username || '';
    if (!username || !/dataimpulse/i.test(proxy.host) || !username.includes('__')) return proxy;
    const cleaned = username.replace(/;sessid\.[^;]*/i, '');
    return { ...proxy, username: `${cleaned};sessid.${sessionId}` };
};

export interface IPersona {
    userAgent: string;
    os: 'windows' | 'macos' | 'linux' | 'android' | 'ios';
    navigatorPlatform: string;
    uaPlatform: string;
    platformVersion: string;
    architecture: string;
    model: string;
    mobile: boolean;
    screenWidth: number;
    screenHeight: number;
    windowWidth: number;
    windowHeight: number;
    timezone: string;
    locale: string;
    languages: string[];
    acceptLanguage: string;
    hardwareConcurrency: number;
    deviceMemory: number;
    webglVendor: string;
    webglRenderer: string;
    maxTouchPoints: number;
    dpr: number;
    windowX: number;
    windowY: number;
}

interface IGeoInfo { timezone: string; locale: string; languages: string[] }

const COUNTRY_GEO: Record<string, IGeoInfo> = {
    us: { timezone: 'America/New_York', locale: 'en-US', languages: ['en-US', 'en'] },
    gb: { timezone: 'Europe/London', locale: 'en-GB', languages: ['en-GB', 'en-US', 'en'] },
    uk: { timezone: 'Europe/London', locale: 'en-GB', languages: ['en-GB', 'en-US', 'en'] },
    ca: { timezone: 'America/Toronto', locale: 'en-CA', languages: ['en-CA', 'en'] },
    au: { timezone: 'Australia/Sydney', locale: 'en-GB', languages: ['en-GB', 'en-US', 'en'] },
    nz: { timezone: 'Pacific/Auckland', locale: 'en-NZ', languages: ['en-NZ', 'en'] },
    ie: { timezone: 'Europe/Dublin', locale: 'en-IE', languages: ['en-IE', 'en'] },
    de: { timezone: 'Europe/Berlin', locale: 'de-DE', languages: ['de-DE', 'de', 'en'] },
    fr: { timezone: 'Europe/Paris', locale: 'fr-FR', languages: ['fr-FR', 'fr', 'en'] },
    es: { timezone: 'Europe/Madrid', locale: 'es-ES', languages: ['es-ES', 'es', 'en'] },
    it: { timezone: 'Europe/Rome', locale: 'it-IT', languages: ['it-IT', 'it', 'en'] },
    nl: { timezone: 'Europe/Amsterdam', locale: 'nl-NL', languages: ['nl-NL', 'nl', 'en'] },
    be: { timezone: 'Europe/Brussels', locale: 'nl-BE', languages: ['nl-BE', 'nl', 'en'] },
    ch: { timezone: 'Europe/Zurich', locale: 'de-CH', languages: ['de-CH', 'de', 'en'] },
    at: { timezone: 'Europe/Vienna', locale: 'de-AT', languages: ['de-AT', 'de', 'en'] },
    se: { timezone: 'Europe/Stockholm', locale: 'sv-SE', languages: ['sv-SE', 'sv', 'en'] },
    no: { timezone: 'Europe/Oslo', locale: 'nb-NO', languages: ['nb-NO', 'no', 'en'] },
    dk: { timezone: 'Europe/Copenhagen', locale: 'da-DK', languages: ['da-DK', 'da', 'en'] },
    fi: { timezone: 'Europe/Helsinki', locale: 'fi-FI', languages: ['fi-FI', 'fi', 'en'] },
    pl: { timezone: 'Europe/Warsaw', locale: 'pl-PL', languages: ['pl-PL', 'pl', 'en'] },
    pt: { timezone: 'Europe/Lisbon', locale: 'pt-PT', languages: ['pt-PT', 'pt', 'en'] },
    br: { timezone: 'America/Sao_Paulo', locale: 'pt-BR', languages: ['pt-BR', 'pt', 'en'] },
    mx: { timezone: 'America/Mexico_City', locale: 'es-MX', languages: ['es-MX', 'es', 'en'] },
    ar: { timezone: 'America/Argentina/Buenos_Aires', locale: 'es-AR', languages: ['es-AR', 'es', 'en'] },
    cl: { timezone: 'America/Santiago', locale: 'es-CL', languages: ['es-CL', 'es', 'en'] },
    co: { timezone: 'America/Bogota', locale: 'es-CO', languages: ['es-CO', 'es', 'en'] },
    in: { timezone: 'Asia/Kolkata', locale: 'en-IN', languages: ['en-IN', 'en'] },
    pk: { timezone: 'Asia/Karachi', locale: 'en-PK', languages: ['en-PK', 'en'] },
    id: { timezone: 'Asia/Jakarta', locale: 'id-ID', languages: ['id-ID', 'id', 'en'] },
    ph: { timezone: 'Asia/Manila', locale: 'en-PH', languages: ['en-PH', 'en'] },
    sg: { timezone: 'Asia/Singapore', locale: 'en-SG', languages: ['en-SG', 'en'] },
    my: { timezone: 'Asia/Kuala_Lumpur', locale: 'en-MY', languages: ['en-MY', 'en'] },
    jp: { timezone: 'Asia/Tokyo', locale: 'ja-JP', languages: ['ja-JP', 'ja', 'en'] },
    kr: { timezone: 'Asia/Seoul', locale: 'ko-KR', languages: ['ko-KR', 'ko', 'en'] },
    hk: { timezone: 'Asia/Hong_Kong', locale: 'zh-HK', languages: ['zh-HK', 'zh', 'en'] },
    tw: { timezone: 'Asia/Taipei', locale: 'zh-TW', languages: ['zh-TW', 'zh', 'en'] },
    th: { timezone: 'Asia/Bangkok', locale: 'th-TH', languages: ['th-TH', 'th', 'en'] },
    vn: { timezone: 'Asia/Ho_Chi_Minh', locale: 'vi-VN', languages: ['vi-VN', 'vi', 'en'] },
    ae: { timezone: 'Asia/Dubai', locale: 'en-AE', languages: ['en-AE', 'en'] },
    sa: { timezone: 'Asia/Riyadh', locale: 'ar-SA', languages: ['ar-SA', 'ar', 'en'] },
    il: { timezone: 'Asia/Jerusalem', locale: 'he-IL', languages: ['he-IL', 'he', 'en'] },
    tr: { timezone: 'Europe/Istanbul', locale: 'tr-TR', languages: ['tr-TR', 'tr', 'en'] },
    ru: { timezone: 'Europe/Moscow', locale: 'ru-RU', languages: ['ru-RU', 'ru', 'en'] },
    ua: { timezone: 'Europe/Kyiv', locale: 'uk-UA', languages: ['uk-UA', 'uk', 'en'] },
    za: { timezone: 'Africa/Johannesburg', locale: 'en-ZA', languages: ['en-ZA', 'en'] },
    ng: { timezone: 'Africa/Lagos', locale: 'en-NG', languages: ['en-NG', 'en'] },
    ke: { timezone: 'Africa/Nairobi', locale: 'en-KE', languages: ['en-KE', 'en'] },
    eg: { timezone: 'Africa/Cairo', locale: 'ar-EG', languages: ['ar-EG', 'ar', 'en'] },
};

const GPU_POOL = [
    { vendor: 'Google Inc. (NVIDIA)', renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)' },
    { vendor: 'Google Inc. (NVIDIA)', renderer: 'ANGLE (NVIDIA, NVIDIA GeForce GTX 1660 SUPER Direct3D11 vs_5_0 ps_5_0, D3D11)' },
    { vendor: 'Google Inc. (Intel)', renderer: 'ANGLE (Intel, Intel(R) UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0, D3D11)' },
    { vendor: 'Google Inc. (AMD)', renderer: 'ANGLE (AMD, AMD Radeon RX 580 Series Direct3D11 vs_5_0 ps_5_0, D3D11)' },
];

const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T>(arr: T[]): T => arr[randInt(0, arr.length - 1)];

const inferOS = (ua: string): IPersona['os'] => {
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    if (/Macintosh|Mac OS X/i.test(ua)) return 'macos';
    if (/Linux/i.test(ua)) return 'linux';
    return 'windows';
};

const osDetails = (os: IPersona['os']): Pick<IPersona, 'navigatorPlatform' | 'uaPlatform' | 'platformVersion' | 'architecture' | 'model' | 'maxTouchPoints'> => {
    if (os === 'windows') return { navigatorPlatform: 'Win32', uaPlatform: 'Windows', platformVersion: pick(['10.0.0', '15.0.0']), architecture: 'x86', model: '', maxTouchPoints: 0 };
    if (os === 'macos') return { navigatorPlatform: 'MacIntel', uaPlatform: 'macOS', platformVersion: pick(['14.6.0', '13.6.0', '15.1.0']), architecture: 'x86', model: '', maxTouchPoints: 0 };
    if (os === 'linux') return { navigatorPlatform: 'Linux x86_64', uaPlatform: 'Linux', platformVersion: '', architecture: 'x86', model: '', maxTouchPoints: 0 };
    if (os === 'android') return { navigatorPlatform: 'Linux armv81', uaPlatform: 'Android', platformVersion: pick(['14.0.0', '13.0.0', '12.0.0']), architecture: 'arm', model: pick(['Pixel 8', 'SM-S918B', 'SM-A546E']), maxTouchPoints: 5 };
    return { navigatorPlatform: 'iPhone', uaPlatform: 'iOS', platformVersion: pick(['17.5.0', '18.0.0']), architecture: 'arm', model: 'iPhone', maxTouchPoints: 5 };
};

const parseResolution = (res: string): { width: number; height: number } | null => {
    const parts = res.replace(/\s/g, '').split(/x/i);
    const width = Number.parseInt(parts[0]);
    const height = Number.parseInt(parts[1]);
    if (!width || !height) return null;
    return { width, height };
};

const normalizeUA = (ua: string, browserMajor: string): string => {
    let out = ua;
    const chromeMatch = out.match(/Chrome\/(\d+)(?:\.\d+){0,3}/);
    if (chromeMatch) {
        const major = Number.parseInt(chromeMatch[1]);
        if (major < 120) {
            out = out.replace(/Chrome\/\d+(?:\.\d+){0,3}/, `Chrome/${browserMajor}.0.0.0`);
            out = out.replace(/\sEdge\/\d+(?:\.\d+)*/, '');
            out = out.replace(/\sOPR\/\d+(?:\.\d+)*/, '');
            out = out.replace(/Version\/\d+(?:\.\d+)*\s/, '');
        }
    }
    return out;
};

export const resolveGeo = (proxy: IProxy | undefined, botSettings: IBotSettings, proxyGeo?: IProxyGeo | null): IGeoInfo => {
    if (process.env.GAB_TIMEZONE || process.env.GAB_LOCALE) {
        const locale = process.env.GAB_LOCALE || 'en-US';
        return {
            timezone: process.env.GAB_TIMEZONE || COUNTRY_GEO.us.timezone,
            locale,
            languages: [locale, locale.split('-')[0]],
        };
    }
    const anySettings = botSettings as any;
    if (anySettings?.timezone) {
        const locale = anySettings.locale || 'en-US';
        return { timezone: anySettings.timezone, locale, languages: [locale, locale.split('-')[0]] };
    }
    if (proxyGeo?.timezone) {
        const cc = (proxyGeo.countryCode || '').toLowerCase();
        const mapped = COUNTRY_GEO[cc];
        const locale = mapped?.locale || 'en-US';
        const languages = mapped?.languages || [locale, locale.split('-')[0]];
        return { timezone: proxyGeo.timezone, locale, languages };
    }
    const username = proxy?.username || '';
    const match = username.match(/__cr\.([a-zA-Z]{2})/) || username.match(/(?:^|[;\-_])cr[._-]?([a-zA-Z]{2})/) || username.match(/country[-_]?([a-zA-Z]{2})/i);
    const country = match ? match[1].toLowerCase() : '';
    if (COUNTRY_GEO[country]) return COUNTRY_GEO[country];
    const systemTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/New_York';
    return { timezone: systemTz, locale: 'en-US', languages: ['en-US', 'en'] };
};

export const pickPersona = (opts: {
    mobileUAs: string[];
    desktopUAs: string[];
    screenResolutions: string[];
    isMobile: boolean;
    proxy?: IProxy;
    proxyGeo?: IProxyGeo | null;
    botSettings: IBotSettings;
    browserVersion: string;
}): IPersona => {
    const browserMajor = (opts.browserVersion.match(/(\d+)/) || ['0', '0'])[1];
    const rawUas = opts.isMobile ? opts.mobileUAs : opts.desktopUAs;
    let pool = rawUas.slice();
    if (pool.length === 0) pool = opts.isMobile ? opts.desktopUAs : opts.mobileUAs;
    if (!opts.isMobile) {
        const windowsUAs = pool.filter((ua) => inferOS(ua) === 'windows');
        if (windowsUAs.length > 0) pool = windowsUAs;
    } else {
        const mobileUAs = pool.filter((ua) => ['android', 'ios'].includes(inferOS(ua)));
        if (mobileUAs.length > 0) pool = mobileUAs;
    }
    const rawUa = pool.length > 0 ? pick(pool) : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
    const userAgent = normalizeUA(rawUa, browserMajor);
    const os = inferOS(userAgent);

    const parsedResolutions = opts.screenResolutions.map(parseResolution).filter((r): r is { width: number; height: number } => !!r);
    let scopedResolutions = parsedResolutions.filter((r) => (opts.isMobile ? r.width <= 600 : r.width > 600));
    if (scopedResolutions.length === 0) scopedResolutions = parsedResolutions;
    if (scopedResolutions.length === 0) scopedResolutions = [{ width: opts.isMobile ? 390 : 1920, height: opts.isMobile ? 844 : 1080 }];
    const resolution = pick(scopedResolutions);

    const details = osDetails(os);
    const geo = resolveGeo(opts.proxy, opts.botSettings, opts.proxyGeo);
    const gpu = pick(GPU_POOL);
    const screenWidth = resolution.width;
    const screenHeight = resolution.height;
    const windowWidth = Math.max(800, Math.min(screenWidth, screenWidth - randInt(0, 80)));
    const windowHeight = Math.max(560, Math.min(screenHeight, screenHeight - randInt(100, 160)));
    const hardwareConcurrency = pick([4, 8, 8, 12, 16]);

    return {
        userAgent,
        os,
        ...details,
        mobile: opts.isMobile,
        screenWidth,
        screenHeight,
        windowWidth,
        windowHeight,
        timezone: geo.timezone,
        locale: geo.locale,
        languages: geo.languages,
        acceptLanguage: geo.languages.map((lang, i) => (i === 0 ? lang : `${lang};q=${Math.max(0.1, 1 - i * 0.1).toFixed(1)}`)).join(','),
        hardwareConcurrency,
        deviceMemory: 8,
        webglVendor: gpu.vendor,
        webglRenderer: gpu.renderer,
        dpr: opts.isMobile ? (os === 'ios' ? 3 : 2.625) : 1,
        windowX: randInt(0, 120),
        windowY: randInt(0, 80),
    };
};

const coherenceScript = (p: IPersona) => {
    const w: any = window;
    const nav: any = navigator;

    const defineGetter = (obj: any, prop: string, getter: () => any) => {
        try {
            Object.defineProperty(obj, prop, { get: getter, configurable: true });
        } catch {
            // ignore
        }
    };

    defineGetter(nav, 'webdriver', () => false);
    defineGetter(nav, 'platform', () => p.navigatorPlatform);
    defineGetter(nav, 'language', () => p.locale);
    defineGetter(nav, 'languages', () => p.languages);
    defineGetter(nav, 'hardwareConcurrency', () => p.hardwareConcurrency);
    defineGetter(nav, 'deviceMemory', () => p.deviceMemory);
    defineGetter(nav, 'maxTouchPoints', () => p.maxTouchPoints);
    defineGetter(w, 'devicePixelRatio', () => p.dpr);

    try {
        const screenProto = Object.getPrototypeOf(w.screen);
        defineGetter(screenProto, 'width', () => p.screenWidth);
        defineGetter(screenProto, 'height', () => p.screenHeight);
        defineGetter(screenProto, 'availWidth', () => p.screenWidth);
        defineGetter(screenProto, 'availHeight', () => (p.mobile ? p.screenHeight : p.screenHeight - 40));
        defineGetter(screenProto, 'availLeft', () => 0);
        defineGetter(screenProto, 'availTop', () => 0);
        defineGetter(screenProto, 'colorDepth', () => 24);
        defineGetter(screenProto, 'pixelDepth', () => 24);
    } catch {
        // ignore
    }

    const patchWebGL = (proto: any) => {
        if (!proto || !proto.getParameter) return;
        const originalGetParameter = proto.getParameter;
        proto.getParameter = function (parameter: number) {
            if (parameter === 37445) return p.webglVendor;
            if (parameter === 37446) return p.webglRenderer;
            return originalGetParameter.call(this, parameter);
        };
    };
    patchWebGL(w.WebGLRenderingContext && w.WebGLRenderingContext.prototype);
    patchWebGL(w.WebGL2RenderingContext && w.WebGL2RenderingContext.prototype);

    if (p.mobile) {
        defineGetter(w, 'innerWidth', () => p.screenWidth);
        defineGetter(w, 'innerHeight', () => p.screenHeight);
        defineGetter(w, 'outerWidth', () => p.screenWidth);
        defineGetter(w, 'outerHeight', () => p.screenHeight);
    }
};

export const resetAdCookies = async (page: Page, level: 'nid' | 'light' | 'full' = 'nid') => {
    const nidNames = new Set(['NID', '__Secure-ENID']);
    const lightNames = new Set(['Conversion', 'IDE', 'ANID', 'DSID', 'test_cookie', '1P_JAR', '_gcl_au', '_gcl_aw', '_gcl_dc', '_gcl_gb', '__gads', '__gpi']);
    const fullNames = new Set([...lightNames, 'NID', 'SNID', '__Secure-STRP', '__Secure-3PSID', '__Secure-3PAPISID', '__Secure-3PSIDTS']);
    const names = level === 'full' ? fullNames : level === 'nid' ? nidNames : lightNames;
    const adDomains = /(^|\.)(doubleclick\.net|googleadservices\.com|googlesyndication\.com|google-analytics\.com|googletagmanager\.com)$/i;
    const client = await page.target().createCDPSession();
    try {
        const { cookies } = await client.send('Network.getAllCookies');
        let deleted = 0;
        for (const c of cookies as any[]) {
            const domain = String(c.domain || '').replace(/^\./, '');
            const isGoogleDomain = /(^|\.)google\.com$/i.test(domain);
            let shouldDelete: boolean;
            if (level === 'nid') {
                shouldDelete = isGoogleDomain && nidNames.has(c.name);
            } else {
                shouldDelete = adDomains.test(domain) || (isGoogleDomain && names.has(c.name));
            }
            if (!shouldDelete) continue;
            try {
                await client.send('Network.deleteCookies', { name: c.name, domain: c.domain, path: c.path });
                deleted++;
            } catch (error) {
                console.error(`Failed to delete cookie ${c.name}@${c.domain}:`, error);
            }
        }
        return deleted;
    } finally {
        try { await client.detach(); } catch { /* ignore */ }
    }
};

const buildInjectedFingerprint = (persona: IPersona, browserVersion: string, hostFp?: { hc?: number; dm?: number; webglVendor?: string | null; webglRenderer?: string | null } | null) => {
    const fullVersion = browserVersion.replace(/^Chrome\//, '');
    const major = (fullVersion.match(/(\d+)/) || ['0', '0'])[1];
    const generator = new FingerprintGenerator({ browsers: ['chrome'], operatingSystems: ['windows'], devices: ['desktop'] } as any);
    const fp = generator.getFingerprint();
    const nav: any = fp.fingerprint.navigator;
    const ua = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${major}.0.0.0 Safari/537.36`;
    nav.userAgent = ua;
    nav.appVersion = ua.replace(/^Mozilla\//, '');
    nav.platform = 'Win32';
    nav.language = persona.locale;
    nav.languages = persona.languages;
    nav.hardwareConcurrency = hostFp?.hc || persona.hardwareConcurrency;
    nav.deviceMemory = hostFp?.dm || persona.deviceMemory;
    nav.maxTouchPoints = 0;
    nav.webdriver = false;
    nav.userAgentData = {
        brands: [
            { brand: 'Not:A-Brand', version: '99' },
            { brand: 'Chromium', version: major },
            { brand: 'Google Chrome', version: major },
        ],
        mobile: false,
        platform: 'Windows',
        architecture: 'x86',
        bitness: '64',
        model: '',
        platformVersion: '15.0.0',
        uaFullVersion: fullVersion,
        fullVersionList: [
            { brand: 'Not:A-Brand', version: '99.0.0.0' },
            { brand: 'Chromium', version: fullVersion },
            { brand: 'Google Chrome', version: fullVersion },
        ],
        wow64: false,
    };
    const w = persona.screenWidth;
    const h = persona.screenHeight;
    fp.fingerprint.screen = {
        availTop: 0,
        availLeft: 0,
        pageXOffset: 0,
        pageYOffset: 0,
        screenX: 0,
        hasHDR: false,
        width: w,
        height: h,
        availWidth: w,
        availHeight: h - 40,
        clientWidth: w,
        clientHeight: h - 128,
        innerWidth: w,
        innerHeight: h - 128,
        outerWidth: w,
        outerHeight: h - 40,
        colorDepth: 24,
        pixelDepth: 24,
        devicePixelRatio: 1,
    };
    (fp.fingerprint as any).videoCard = hostFp?.webglRenderer
        ? { vendor: hostFp.webglVendor || persona.webglVendor, renderer: hostFp.webglRenderer }
        : { vendor: persona.webglVendor, renderer: persona.webglRenderer };
    fp.headers['user-agent'] = ua;
    fp.headers['sec-ch-ua'] = `"Not:A-Brand";v="99", "Chromium";v="${major}", "Google Chrome";v="${major}"`;
    fp.headers['sec-ch-ua-platform'] = '"Windows"';
    fp.headers['sec-ch-ua-mobile'] = '?0';
    fp.headers['accept-language'] = persona.acceptLanguage;
    return fp;
};

const privacyNoiseScript = (cfg: any) => {
    const seed = cfg.seed || 1;
    if (!cfg.noise) return;
    try {
        const origToDataURL = HTMLCanvasElement.prototype.toDataURL;
        // @ts-ignore
        HTMLCanvasElement.prototype.toDataURL = function (...args: any[]) {
            try {
                if (this.width > 0 && this.height > 0) {
                    const clone = document.createElement('canvas');
                    clone.width = this.width;
                    clone.height = this.height;
                    const ctx = clone.getContext('2d');
                    if (ctx) {
                        ctx.drawImage(this, 0, 0);
                        const x = seed % this.width;
                        const y = Math.floor(seed / Math.max(1, this.width)) % this.height;
                        const img = ctx.getImageData(x, y, 1, 1);
                        img.data[0] = (img.data[0] + (seed % 7) + 1) % 256;
                        img.data[1] = (img.data[1] + ((seed >> 3) % 5) + 1) % 256;
                        ctx.putImageData(img, x, y);
                        // @ts-ignore
                        return origToDataURL.apply(clone, args);
                    }
                }
            } catch { /* fall through */ }
            // @ts-ignore
            return origToDataURL.apply(this, args);
        };
    } catch { /* ignore */ }
    try {
        const origGetImageData = CanvasRenderingContext2D.prototype.getImageData;
        // @ts-ignore
        CanvasRenderingContext2D.prototype.getImageData = function (...args: any[]) {
            // @ts-ignore
            const img = origGetImageData.apply(this, args);
            try {
                if (img && img.data && img.data.length > 4) {
                    const idx = 4 * (seed % Math.floor(img.data.length / 4));
                    img.data[idx] = (img.data[idx] + (seed % 3) + 1) % 256;
                }
            } catch { /* ignore */ }
            return img;
        };
    } catch { /* ignore */ }
    try {
        const origGetChannelData = AudioBuffer.prototype.getChannelData;
        const seen = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
        // @ts-ignore
        AudioBuffer.prototype.getChannelData = function (channel: number) {
            // @ts-ignore
            const arr = origGetChannelData.call(this, channel);
            try {
                if (seen && arr && arr.length > 0 && !seen.has(arr)) {
                    seen.add(arr);
                    const i = Math.min(arr.length - 1, 200 + (seed % 300));
                    arr[i] = arr[i] + (((seed % 1000) / 1000) - 0.5) * 1e-6;
                }
            } catch { /* ignore */ }
            return arr;
        };
    } catch { /* ignore */ }
};

export const applyPersona = async (page: Page, persona: IPersona, browserVersion: string, fingerprintRotation = false) => {
    const nativeTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const nativeLocale = Intl.DateTimeFormat().resolvedOptions().locale || 'en-US';

    if (persona.timezone && persona.timezone !== nativeTz) {
        try {
            await page.emulateTimezone(persona.timezone);
        } catch (error) {
            console.error(`Failed to emulate timezone ${persona.timezone}:`, error);
        }
    }

    const client = await page.target().createCDPSession();
    try {
        const injectedFingerprint = fingerprintRotation && !persona.mobile;
        if (persona.locale && persona.locale !== nativeLocale) {
            try {
                await client.send('Emulation.setLocaleOverride', { locale: persona.locale });
            } catch (error) {
                console.error('Emulation.setLocaleOverride not supported:', error);
            }
            if (!injectedFingerprint) {
                await page.setExtraHTTPHeaders({ 'Accept-Language': persona.acceptLanguage });
            }
        }

        if (injectedFingerprint) {
            try {
                // Detect sites (e.g. BrowserScan) flag fingerprint-injector's proxied
                // navigator.language/languages getters. Save the native descriptors
                // first and restore them after the injector's script runs.
                await page.evaluateOnNewDocument(() => {
                    try {
                        const d1 = Object.getOwnPropertyDescriptor(Navigator.prototype, 'language');
                        const d2 = Object.getOwnPropertyDescriptor(Navigator.prototype, 'languages');
                        (window as any).__gabNativeLang = { d1, d2 };
                    } catch { /* ignore */ }
                });
                const hostFp = await page.evaluate(() => {
                    let webglVendor: string | null = null;
                    let webglRenderer: string | null = null;
                    try {
                        const c = document.createElement('canvas');
                        const gl = c.getContext('webgl');
                        const dbg = gl && (gl as any).getExtension('WEBGL_debug_renderer_info');
                        if (gl && dbg) {
                            webglVendor = (gl as any).getParameter(dbg.UNMASKED_VENDOR_WEBGL);
                            webglRenderer = (gl as any).getParameter(dbg.UNMASKED_RENDERER_WEBGL);
                        }
                    } catch { /* ignore */ }
                    return { hc: (navigator as any).hardwareConcurrency, dm: (navigator as any).deviceMemory, webglVendor, webglRenderer };
                }).catch(() => null);
                const fp = buildInjectedFingerprint(persona, browserVersion, hostFp);
                await new FingerprintInjector().attachFingerprintToPuppeteer(page, fp as any);
                await page.evaluateOnNewDocument(() => {
                    try {
                        const s = (window as any).__gabNativeLang;
                        if (s && s.d1) Object.defineProperty(Navigator.prototype, 'language', s.d1);
                        if (s && s.d2) Object.defineProperty(Navigator.prototype, 'languages', s.d2);
                    } catch { /* ignore */ }
                });
            } catch (error) {
                console.error('Failed to attach fingerprint injector, falling back to native:', error);
            }
        }

        const spoofFingerprint = process.env.GAB_SPOOF_FINGERPRINT === "1" || persona.mobile;
        if (spoofFingerprint && !injectedFingerprint) {
            const fullVersion = browserVersion.replace(/^Chrome\//, '');
            await page.setUserAgent(persona.userAgent, {
                platform: persona.uaPlatform,
                platformVersion: persona.platformVersion,
                architecture: persona.architecture,
                model: persona.model,
                mobile: persona.mobile,
                fullVersionList: [
                    { brand: 'Google Chrome', version: fullVersion },
                    { brand: 'Chromium', version: fullVersion },
                ],
            } as any);
            await page.evaluateOnNewDocument(coherenceScript as any, persona);
        }

        try {
            await page.evaluateOnNewDocument(privacyNoiseScript as any, {
                seed: fingerprintRotation ? Math.floor(Math.random() * 1000000000) : 0,
                locale: persona.locale,
                languages: persona.languages,
                noise: fingerprintRotation,
            });
        } catch (error) {
            console.error('Failed to install privacy noise/locale script:', error);
        }

        try {
            if (!injectedFingerprint) {
                const { windowId } = await client.send('Browser.getWindowForTarget');
                await client.send('Browser.setWindowBounds', {
                    windowId,
                    bounds: { left: persona.windowX, top: persona.windowY, width: persona.windowWidth, height: persona.windowHeight, windowState: 'normal' },
                });
                await new Promise((resolve) => setTimeout(resolve, 300));

                if (persona.mobile) {
                    await client.send('Emulation.setDeviceMetricsOverride', {
                        width: persona.screenWidth,
                        height: persona.screenHeight,
                        screenWidth: persona.screenWidth,
                        screenHeight: persona.screenHeight,
                        deviceScaleFactor: persona.dpr,
                        mobile: true,
                        screenOrientation: { type: 'portraitPrimary', angle: 0 },
                    });
                    await client.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
                }
            }
        } catch (error) {
            console.error('Failed to apply window metrics:', error);
        }
    } finally {
        try { await client.detach(); } catch { /* ignore */ }
    }
};
