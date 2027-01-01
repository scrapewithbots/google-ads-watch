import { GAB_Logger } from "../logger/logs";
import { Browser, Page, Target } from "puppeteer";
import { Delay } from "./delay";
import { IProxy } from "./types";
import { disableImagesOnPage, getElementByXpath, humanClick, humanScroll, humanType, installMouseHelper, isElementExistsByXpath, randomNum, sleep } from "./util";
import { IPersona, applyPersona as applyStealthPersona } from "./stealth";
import { GAB_Communicator } from "../communicator/communicator";

export class BotWorkFlow {

    private page: Page;
    private readonly browser: Browser;
    private readonly logger: GAB_Logger = GAB_Logger.getInstance();
    private readonly comm: GAB_Communicator = GAB_Communicator.getInstance();
    private delay;

    constructor(browser: Browser, page: Page) {
        this.browser = browser;
        this.page = page;
        this.delay = new Delay();
    }

    public async createTab(IS_INCOGNITO_MODE: boolean): Promise<Page> {
        if (IS_INCOGNITO_MODE) {
            this.logger.info("Creating Incognito Tab...");
            const context = await this.browser.createBrowserContext();
            this.page = await context.newPage();
        } else {
            this.logger.info("Creating Tab...");
            this.page = await this.browser.newPage();
        }
        await this.delay.wait(1);
        return this.page;
    }

    public async closeBlankTab() {
        this.logger.info("Closing Blank Page...");
        const [blankPage] = await this.browser.pages();
        await blankPage.close();
    }

    public async setProxyAuthentication(PROXY: IProxy) {
        this.logger.info("Setting Proxies Authentication If Needed...");
        if (PROXY.username !== "" && PROXY.username !== undefined && PROXY.password !== "" && PROXY.password !== undefined) {
            this.logger.info(`Authenticating Proxy...${PROXY.type}://${PROXY.host}:${PROXY.port}`);
            this.browser.on('targetcreated', async (target: Target) => {
                const newPage = await target.page();
                if (newPage && PROXY.username && PROXY.password) {
                    this.logger.info('Authenticating Proxy For New Tab...');
                    newPage.authenticate({
                        username: PROXY.username,
                        password: PROXY.password
                    });
                    this.logger.info("Proxy Authentication Successful for new tab...");
                }
            })
            await this.page.authenticate({
                username: PROXY.username,
                password: PROXY.password
            });
            this.logger.info("Proxy Authentication Successful...");
        } else {
            this.logger.info("No Proxy Authentication Required.");
        }
    }

    public async disableImagesOnPage(IS_IMAGES_DISABLED: boolean) {
        if (IS_IMAGES_DISABLED) {
            this.logger.info("Disabling Images...");
            await disableImagesOnPage(this.page);
        }
    }

    public async setMouseMovements() {
        if (process.env.GAB_MOUSE_HELPER !== "1") return;
        this.logger.info("Enabling Mouse Movements (debug helper)...");
        await installMouseHelper(this.page)
    }

    public async runBrowserScanCheck(): Promise<string> {
        this.logger.info("Running BrowserScan bot-detection check...");
        try {
            await this.page.goto('https://www.browserscan.net/bot-detection', { waitUntil: 'domcontentloaded', timeout: 60000 });
        } catch (error) {
            this.logger.warn(`BrowserScan navigation failed: ${(error as Error).message}`);
        }
        let verdict = 'UNKNOWN';
        for (let i = 0; i < 30; i++) {
            await sleep(1000);
            const v = await this.page.evaluate(() => {
                const t = document.body ? document.body.innerText : '';
                const m = t.match(/Test Results:\s*(Normal|Robot)/i);
                return m ? m[1] : '';
            }).catch(() => '');
            if (v) { verdict = v; break; }
        }
        this.logger.info(`BrowserScan verdict: ${verdict}`);
        return verdict;
    }

    public async applyPersona(persona: IPersona, browserVersion: string, fingerprintRotation = false) {
        this.logger.info("Applying Browser Persona...");
        await applyStealthPersona(this.page, persona, browserVersion, fingerprintRotation);
        const nativeUa = await this.page.evaluate(() => navigator.userAgent).catch(() => persona.userAgent);
        const nativeScreen = await this.page.evaluate(() => `${window.screen.width}x${window.screen.height}`).catch(() => `${persona.screenWidth}x${persona.screenHeight}`);
        this.logger.info(`User Agent: ${nativeUa}`);
        this.logger.info(`Timezone: ${persona.timezone} | Locale: ${persona.locale} | Screen: ${nativeScreen} | Window: ${persona.windowWidth}x${persona.windowHeight}`);
        this.comm.sendToBotMainWindow({
            type: "STATISTICS",
            payload: { statType: "USER_AGENT", statValue: nativeUa }
        });
        this.comm.sendToBotMainWindow({
            type: "STATISTICS",
            payload: { statType: "SCREEN_RESOLUTION", statValue: nativeScreen }
        });
        return nativeUa;
    }

    public async setUserAgent(MOBILE_UAs: string[], DESKTOP_UAs: string[], IS_MOBILE: boolean) {
        const browserVersion = await this.page.browser().version();
        this.logger.warn(`Browser Version: ${browserVersion}`);
        this.logger.info("Setting User Agent...");
        const userAgent = IS_MOBILE ? MOBILE_UAs[randomNum(0, MOBILE_UAs.length - 1)] : DESKTOP_UAs[randomNum(0, DESKTOP_UAs.length - 1)];
        this.logger.info(`Selected User Agent: ${userAgent}`);
        this.comm.sendToBotMainWindow({
            type: "STATISTICS",
            payload: { statType: "USER_AGENT", statValue: userAgent }
        });
        await this.page.setUserAgent(userAgent, {
            platform: IS_MOBILE ? 'Android' : 'Windows',
            platformVersion: IS_MOBILE ? '12.0' : 'latest',
            architecture: IS_MOBILE ? 'arm64' : 'x86-64',
            model: '',
            mobile: IS_MOBILE,
            fullVersionList: [
                {
                    "brand": "Google Chrome",
                    "version": `${browserVersion}`
                },
                {
                    "brand": "Chromium",
                    "version": `${browserVersion}`
                }]
        });
        return userAgent;
    }

    public async setScreenResolution(SCREEN_RESOLUTIONS: string[], IS_MOBILE: boolean) {
        this.logger.info("Setting Screen Resolution...");
        const screenResolutionsFiltered = SCREEN_RESOLUTIONS.filter(res => {
            const width = Number.parseInt(res.replace(/\s/g, '').split("x")[0]);
            const height = Number.parseInt(res.replace(/\s/g, '').split("x")[1]);
            if (height && width)
                return true;
            else
                return false;
            // if (IS_MOBILE)
            //     return (width <= 600 && height <= 800)
            // else
            //     return (width > 600 && height > 600)
        })
        const screenResolution = screenResolutionsFiltered[randomNum(0, screenResolutionsFiltered.length - 1)];
        //if (!screenResolution) throw new Error("No Suitable Screen Resolution Found. \nFor Desktop Mode, Please Add A Resolution Greater Than 600x600. \nFor Mobile Mode, Please Add A Resolution Less Than 600x800.");
        if (!screenResolution) throw new Error("No Suitable Screen Resolution Found.");

        this.logger.info(`Selected Screen Resolution: ${screenResolution}`);
        const width = Number.parseInt(screenResolution.replace(/\s/g, '').split("x")[0]);
        const height = Number.parseInt(screenResolution.replace(/\s/g, '').split("x")[1]);
        this.logger.info(`Selected Screen Resolution: ${width}x${height}`);
        this.comm.sendToBotMainWindow({
            type: "STATISTICS",
            payload: { statType: "SCREEN_RESOLUTION", statValue: screenResolution }
        });
        await this.page.setViewport({ height, width, isMobile: IS_MOBILE });
        return screenResolution;
    }

    public async navigateToBrowserInfoPage() {
        this.logger.info("Navigating to My Browser Info...");
        await this.page.goto('https://mybrowserinfo.com/', { timeout: 180 * 1000 });
        await this.delay.wait(3);
    }

    public async navigateToBrowserBotDetectionPages(browserBotDetectionPages: string[]) {
        this.logger.info("Navigating to Browser Bot Detection Pages...");

        for (const page of browserBotDetectionPages) {
            await this.page.goto(page, { waitUntil: 'networkidle2', timeout: 180 * 1000 });
            // await evaluateWrapper(this.page, `() => window.dummyFn()`, "")
            // await this.delay.wait(1)
            // await evaluateWrapper(this.page, `() => document.getElementById('detections-json')`, "")
            // await this.delay.wait(1)
            // await evaluateWrapper(this.page, `() => document.getElementsByClassName('div')`, "")
            await this.delay.wait(10);
        }
    }
    public async navigateToGoogleSearchPage(GOOGLE_URL: string) {
        this.logger.info(`Reaching: ${GOOGLE_URL}`);
        await this.page.goto(`https://${GOOGLE_URL}`, { waitUntil: 'domcontentloaded', timeout: 45 * 1000 });
    }

    public async searchGoogle(KEYWORD: string) {
        this.logger.info(`Searching For: ${KEYWORD}`);
        const searchInput = await getElementByXpath(`//input[@name="q"] | //textarea[@name="q"]`, this.page);
        await humanClick(this.page, searchInput);
        await sleep(600 + Math.random() * 800);
        try { await searchInput.focus(); } catch { /* ignore */ }
        await humanType(this.page, KEYWORD);
        await sleep(600 + Math.random() * 900);
        await this.page.keyboard.press('Enter');
        await this.delay.wait(2 + Math.random() * 3);
        this.logger.info("Waiting For Search Results Body Element.");
        try {
            await this.page.waitForSelector("body", { timeout: 60 * 1000 });
        } catch (error) {
            this.logger.info("[AGAIN] Waiting For Search Results Body Element.");
            await this.page.waitForSelector("body", { timeout: 120 * 1000 });
        }
    }

    public async scrollGoogleSearchPage() {
        this.logger.info(`Scrolling Google Search.`);
        const pagesCountNavExist = await isElementExistsByXpath("//*[@id='botstuff']//*[@role='navigation']//table", this.page);
        if (pagesCountNavExist) {
            this.logger.info("SERP pages navigation detected. Scroll is not possible.");
        } else {
            for (let i = 0; i < 3; i++) {
                this.logger.info(`Scrolling Google Search Page ${i + 1} of 3.`);
                await humanScroll(this.page, 800 + Math.floor(Math.random() * 700));
                await this.delay.wait(1.5 + Math.random() * 2);
                if (await getElementByXpath("(//a[@href]//h3[@aria-hidden='true']//span)[1]", this.page)) {
                    this.logger.info("Load More Button Detected. Clicking on it.");
                    const loadMoreButton = await getElementByXpath("(//a[@href]//h3[@aria-hidden='true']//span)[1]", this.page)
                    await loadMoreButton.click();
                    await this.delay.wait(4);
                } else {
                    this.logger.info("No load more button detected.");
                }
            }
        }
    }

}