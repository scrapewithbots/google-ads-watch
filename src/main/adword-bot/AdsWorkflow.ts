
import { IConfig } from "./types";

import { Page } from 'puppeteer';
import { centerAndBorder, getElementByXpath, getElementsByXpath, randomNum, isElementExistsByXpath, evaluateWrapper, humanClick, humanScroll } from './util';
import { Delay } from "./delay";
import { getWebsites } from "./Settings";

type TFoundAds = Array<{ website: string, index: number }>;
type TNotFoundAds = Array<{ website?: string }>;

export default class AdsWorkFlow {

    private readonly config: IConfig;
    private xpath = "";
    private clickableXpath = "";
    private readonly gabLog: any;
    private delay;

    private IS_PRODUCT_ADS_WITH_MODERN_UI = false;
    //@ts-ignore
    private IS_PRODUCT_ADS_WITH_LEGACY_UI = false;
    //@ts-ignore
    private IS_TEXT_ADS_WITH_MODERN_UI = false;
    //@ts-ignore
    private IS_TEXT_ADS_WITH_LEGACY_UI = false;

    constructor(readonly settings: IConfig, gabLog: any) {
        this.config = settings;
        this.gabLog = gabLog;
        this.delay = new Delay();
    }

    public async clickAd(index: number, website: string, page: Page) {

        const { BOT_SETTINGS: { maxSeconds: MAX_DELAY, minSeconds: MIN_DELAY } } = this.config;

        // const html = `<a href="http://example.com:81/" target="_blank">click</a>`;
        // await page.evaluate((html) => {
        //     document.body.innerHTML = html;
        // }, html);

        // await this.delay.wait(2)
        // const targetAd = await getElementByXpath(`//a`, page);
        const targetAdXpath = `(${this.xpath})[${index + 1}]`;
        const mainXpath = `${targetAdXpath}${this.clickableXpath}`;
        this.gabLog.info({ mainXpath, targetAdXpath });

        const targetAd = await getElementByXpath(targetAdXpath, page);
        await centerAndBorder(targetAd, { style: "solid", color: "blue", width: 10 });
        await this.delay.wait(randomNum(MIN_DELAY, MAX_DELAY));

        this.gabLog.info(`Clicking Ad For: ${website} at position: ${index}`);

        const clickTracking: string[] = [];
        const trackRequest = (req: any) => {
            try {
                const u = req.url();
                if (/googleadservices\.com\/pagead\/(aclk|conversion|set_partitioned_cookie)|\/aclk\?|doubleclick\.net\/ccm\/collect|pagead\/conversion/i.test(u)) {
                    clickTracking.push(u.slice(0, 300));
                }
            } catch { /* ignore */ }
        };
        const trackingBrowser = page.browser();
        const targetHandler = async (target: any) => {
            try {
                const p = await target.page();
                if (p) p.on('request', trackRequest);
            } catch { /* ignore */ }
        };
        page.on('request', trackRequest);
        trackingBrowser.on('targetcreated', targetHandler);

        if (this.IS_PRODUCT_ADS_WITH_MODERN_UI) {
            const pageTarget = page.target(); //s
            const browser = page.browser();
            await humanClick(page, targetAd);
            this.gabLog.info("Ad Clicked, Waiting For Tab To Be Stabilize.")
            //browser.once('targetcreated', target => console.log("TARGET CREATED"));
            //const newPagePromise = new Promise<Page>(x => browser.once('targetcreated', target => x(target.page())));
            try {
                await this.delay.wait(5);
                //throw new Error("Artifical error")
                await browser.waitForTarget(target => target.opener() === pageTarget);
            } catch (error) {
                const err = error as Error;
                this.gabLog.error("Error while waiting for new target tab: " + err.message);
                for (let i = 0; i < 8; i++) {
                    await this.delay.wait(5);
                    const pages = await browser.pages();
                    this.gabLog.warn(`Attempt ${i} to find new tab. Total tabs: ${pages.length}.`);
                    if (pages.length > 1) {
                        this.gabLog.warn("New tab found.");
                        break;
                    }
                }
            }
        }

        else {
            const adLinkElem = await getElementsByXpath(mainXpath, targetAd)
            const adLinkHandle = adLinkElem[0];
            const adLinkHref = await evaluateWrapper(adLinkHandle, `e => e.href`, "")
            this.gabLog.info(`Ad Text: ${adLinkHref}`);
            // this.gabLog.info(`Ad Link: ${await adLinkHandle.evaluate((e: any) => e.href)}`);
            this.gabLog.info("Ad Clicked. Waiting For Navigation To Load.")
            await humanClick(page, adLinkHandle);
        }

        const browser = page.browser();
        const serpUrl = page.url();
        let adPage: Page | undefined;
        const waitStart = Date.now();
        while (Date.now() - waitStart < 30000) {
            const pages = await browser.pages();
            if (pages.length > 1) {
                adPage = pages[1];
                break;
            }
            const currentUrl = page.url();
            if (currentUrl !== serpUrl && !currentUrl.includes("google.com/search")) {
                adPage = page;
                break;
            }
            await new Promise((resolve) => setTimeout(resolve, 400));
        }
        if (!adPage) {
            const pages = await browser.pages();
            adPage = pages.length > 1 ? pages[1] : page;
        }
        const isNewTab = adPage !== page;
        this.gabLog.info(isNewTab ? "New Tab Detected" : "Navigation Detected");
        if (isNewTab) { try { adPage.on('request', trackRequest); } catch { /* ignore */ } }

        this.gabLog.info(`Waiting For Body Element.`)
        await adPage.waitForSelector("body", { timeout: 60000 });
        await this.delay.wait(3);

        const isNetError = await this.checkIfPageIsNotSiteReachedError(adPage);
        if (isNetError.netError) {
            this.gabLog.warn("Network Error Detected");
            await this.delay.wait(2);
            throw new Error(`After click page is "Site can't be reached". Details: ${isNetError.message}`);
        } else {
            this.gabLog.info("Page is not a net error page.");
        }

        this.gabLog.warn(`Navigated To: ${await adPage.title()}`);
        // await createWaitingPopup(adPage);

        const landingUrl = adPage.url();
        const hasGclid = /[?&](gclid|gbraid|wbraid)=/.test(landingUrl);
        const aclkRequests = clickTracking.filter((u) => /\/aclk\?/.test(u)).length;
        const conversionRequests = clickTracking.filter((u) => /pagead\/conversion/.test(u)).length;
        const doubleclickCollect = clickTracking.filter((u) => /doubleclick\.net\/ccm\/collect/.test(u)).length;
        this.gabLog.info("CLICK_TRACKING " + JSON.stringify({
            website,
            landingUrl: landingUrl.slice(0, 220),
            hasGclid,
            aclkRequests,
            conversionRequests,
            doubleclickCollect,
            totalTracked: clickTracking.length,
            sample: clickTracking.slice(0, 4),
        }));
        try { (page as any).removeListener('request', trackRequest); } catch { /* ignore */ }
        try { (trackingBrowser as any).removeListener('targetcreated', targetHandler); } catch { /* ignore */ }

        this.gabLog.info("Scrolling.")
        await humanScroll(adPage, 900 + Math.floor(Math.random() * 900));
        this.gabLog.info("Scrolling Done.")
        await this.delay.wait(randomNum(MIN_DELAY, MAX_DELAY));
        this.gabLog.info("Browsing page (slower)...")
        await humanScroll(adPage, 300 + Math.floor(Math.random() * 500));
        await this.delay.wait(randomNum(MIN_DELAY, MAX_DELAY));

        if (isNewTab) {
            this.gabLog.info("Closing Tab");
            await adPage.close();
        } else {
            if (!adPage.url().includes("google.com/search")) {
                this.gabLog.info("Going Back.")
                await adPage.goBack({ timeout: 30000 }).catch(() => { /* ignore */ });
                // await createWaitingPopup(adPage);
                await this.delay.wait(1);
            } else {
                this.gabLog.info("Not Going Back.")
                throw new Error("Failed For Some Reason");
            }
        }

        return await getElementByXpath(targetAdXpath, page);
    }

    public async adsExists(page: Page) {

        if (this.settings.BOT_SETTINGS.shoppingAds) {

            this.gabLog.info("Searching For Product Ads...");

            //  if (await isElementExistsByXpath("//div[@class='mnr-c pla-unit' and @data-hveid]", page)) {
            if (await isElementExistsByXpath("//div[contains(@class, 'mnr-c') and @data-hveid]", page)) {
                this.gabLog.warn("Product Ads With Modern UI")
                //  this.xpath = "//div[@class='mnr-c pla-unit' and @data-hveid]";
                this.xpath = "//div[contains(@class, 'mnr-c') and @data-hveid]";
                this.clickableXpath = "//a[1]";
                this.IS_PRODUCT_ADS_WITH_MODERN_UI = true;
                return true;
            } else if (await isElementExistsByXpath("//g-inner-card//a[@data-merchant-id]//ancestor::g-inner-card", page)) {
                this.gabLog.warn("Product Ads With Legacy UI")
                this.xpath = "//g-inner-card//a[@data-merchant-id]//ancestor::g-inner-card";
                this.clickableXpath = "//a[1]";
                this.IS_PRODUCT_ADS_WITH_LEGACY_UI = true;
                return true;
            } else
                return false;

        }

        else {

            this.gabLog.info("Searching For Text Ads...");

            if (await isElementExistsByXpath("//div[@data-text-ad]", page)) {
                this.gabLog.warn("Text Ads With Modern UI")
                this.xpath = "//div[@data-text-ad]";
                this.clickableXpath = "//div//a";
                this.IS_TEXT_ADS_WITH_MODERN_UI = true;
                return true;
            } else if (await isElementExistsByXpath("//w-ad-creative-spacer//parent::div", page)) {
                this.gabLog.warn("Text Ads With Legacy UI")
                this.xpath = "//w-ad-creative-spacer//parent::div";
                this.clickableXpath = "//div//a";
                this.IS_TEXT_ADS_WITH_LEGACY_UI = true;
                return true;
            }
            else
                return false;

        }
    }

    public async expandProductAds(page: Page) {
        if (this.IS_PRODUCT_ADS_WITH_MODERN_UI) {
            try {
                if (await isElementExistsByXpath("(//g-right-button//span)[1]", page)) {
                    this.gabLog.info("Clicking Products Expanding Button.")
                    //  const expandButton = await getElementByXpath("//div[@data-ved]//div[@class='daicon']", page);
                    const expandButton = await getElementByXpath("(//g-right-button//span)[1]", page);
                    await centerAndBorder(expandButton, { style: "solid", color: "red", width: 10 });
                    await humanClick(page, expandButton);
                    this.gabLog.info("Expanding button clicked.")
                } else {
                    this.gabLog.warn("Expanding Button Not Found.")
                }
            } catch (error) {
                const err = error as Error;
                this.gabLog.error(`Error While Clicking Expanding Button. Error: ${err.message}`);
            }
        }
    }

    public async getAllWebsitesAds(page: Page) {

        await this.expandProductAds(page);

        const ads = await getElementsByXpath(this.xpath, page);
        this.gabLog.info(`Total Ads Found: ${ads.length}`);

        const foundAds: TFoundAds = [];
        const notFoundAds: TNotFoundAds = [];

        const excludedWebsites = (await getWebsites())
            .filter((website) => !website.enabled)
            .map((website) => website.website);

        for (const [i, ad] of ads.entries()) {

            const adHTML = await evaluateWrapper(ad, `e => e.innerHTML`, "")
            //writeFileSync(`ad-${i}.html`, adHTML);
            //const websiteAddress = adHTML.match(/data-pcu="([^"]+)"/)?.[1] || null;
            const fullWebsiteAddress = adHTML.match(/data-pcu="([^,"]+)/)?.[1] || null;
            const websiteAddress = fullWebsiteAddress ?
                fullWebsiteAddress.replace(/^https?:\/\//, '')  // Remove http:// or https://
                    .replace(/^www\./, '')        // Remove www.
                    .replace(/\/$/, '')           // Remove trailing slash
                : null;

            const isWebsiteExcluded = excludedWebsites.find(website => adHTML.toLowerCase().includes(website.toLowerCase()));

            if (isWebsiteExcluded) {
                await centerAndBorder(ad, { style: "solid", color: "red", width: 10 });
                this.gabLog.info(`Excluded Ad For: ${isWebsiteExcluded} at: ${i} position.`);
                notFoundAds.push({ website: isWebsiteExcluded });
            } else {
                await centerAndBorder(ad, { style: "solid", color: "#63ed63", width: 10 });
                this.gabLog.info(`Found Ad For: ${websiteAddress} at: ${i} position.`);
                foundAds.push({ website: websiteAddress, index: i });
            }

            await this.delay.wait(0.5);
        }

        const websitesThatDontHaveAds = [];
        return { foundAds, notFoundAds, websitesThatDontHaveAds }

    }

    public async getTargetedWebsitesAds(page: Page) {

        const { WEBSITES } = this.settings;

        await this.expandProductAds(page);

        const ads = await getElementsByXpath(this.xpath, page);
        this.gabLog.info(`Total Ads Found: ${ads.length}`);

        const foundAds: TFoundAds = [];
        const notFoundAds: TNotFoundAds = [];

        for (const [i, ad] of ads.entries()) {

            const adHTML = await evaluateWrapper(ad, `e => e.innerHTML`, "")
            // const adHTML = await ad.evaluate(e => e.innerHTML);
            const targetWebsite = WEBSITES.find(website => adHTML.toLowerCase().includes(website.toLowerCase()));

            if (targetWebsite) {
                this.gabLog.info(`Found Ad For: ${targetWebsite} at: ${i} position.`);
                await centerAndBorder(ad, { style: "solid", color: "#63ed63", width: 10 });
                foundAds.push({ website: targetWebsite, index: i });
            } else {
                await centerAndBorder(ad, { style: "solid", color: "red", width: 10 });
                notFoundAds.push({ website: targetWebsite });
            }

            await this.delay.wait(0.5);
        }

        const websitesThatDontHaveAds = WEBSITES.filter(website => !foundAds.some(ad => ad.website === website));
        return { foundAds, notFoundAds, websitesThatDontHaveAds }
    }

    private async checkIfPageIsNotSiteReachedError(page: Page) {
        //document.getElementById("main-message").textContent.trim().replace(/\s+/g, ' ').trim()
        //class body neterror
        const netErrorExist = await isElementExistsByXpath(`//body[@class="neterror"]`, page)
        console.log({ netErrorExist })
        if (netErrorExist) {
            const mainMessageElemExist = await isElementExistsByXpath(`//div[@id="main-message"]`, page)
            if (mainMessageElemExist) {
                const mainMessageElem = await getElementByXpath(`//div[@id="main-message"]`, page)
                const mainMessageText = await evaluateWrapper(mainMessageElem, `e => e.textContent?.trim().replace(/\s+/g, ' ').trim()`, "")
                // const mainMessageText = await mainMessageElem.evaluate(e => e.textContent?.trim().replace(/\s+/g, ' ').trim());
                return {
                    netError: true,
                    message: mainMessageText ?? "N/A"
                }
            } else {
                return {
                    netError: true,
                    message: "N/A"
                }
            }
        } else {
            return {
                netError: false,
            }
        }
    }

}