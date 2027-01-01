import { Browser, Page } from 'puppeteer';
import puppeteer from 'puppeteer';
import log from 'electron-log';
import * as fse from 'fs-extra';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';
import { spawn, ChildProcess } from 'child_process';
import * as net from 'net';
import * as http from 'http';

import { randomNum, centerAndBorder, waitAndThrowErrorIfTimedOut, evaluateWrapper, sleep } from './util';

import { handleRecaptcha, handleModal, handleConsentForm, handleConvertToEnglish, handleHMAProcedure, checkIfGoogleSERPpageBlocked, handleLocationModal } from './botSpecificFunctions';
import { initiateConfigurations } from './Settings';

import AdsWorkFlow from './AdsWorkflow';
import { BotWorkFlow } from './BotWorkFlow';
import { IProxy, IConfig } from './types';
import { buildSessionProxy, lookupProxyGeo, pickPersona, resetAdCookies, resolveGeo } from './stealth';
import { runCamoufoxRound, resetCamoufoxRunnerStop } from './camoufoxRunner';
import { GAB_Logger } from '../logger/logs';
import { Delay } from './delay';
import { GAB_Communicator } from '../communicator/communicator';
import ClickStats from '../database/models/clickstats.model';
import { app } from 'electron';
import { getDiskSpace } from '../helpers/helpers';

const getFreePort = (): Promise<number> => new Promise((resolve, reject) => {
  const srv = net.createServer();
  srv.unref();
  srv.on('error', reject);
  srv.listen(0, '127.0.0.1', () => {
    const addr = srv.address();
    const port = typeof addr === 'object' && addr ? addr.port : 0;
    srv.close(() => resolve(port));
  });
});

const waitForCdp = (port: number, timeoutMs = 20000): Promise<void> => new Promise((resolve, reject) => {
  const start = Date.now();
  const attempt = () => {
    const req = http.get({ host: '127.0.0.1', port, path: '/json/version', timeout: 1000 }, (res) => {
      res.resume();
      if (res.statusCode === 200) resolve();
      else retry();
    });
    req.on('timeout', () => { req.destroy(); retry(); });
    req.on('error', () => retry());
  };
  const retry = () => {
    if (Date.now() - start > timeoutMs) {
      reject(new Error('Timed out waiting for Chrome DevTools endpoint'));
    } else {
      setTimeout(attempt, 300);
    }
  };
  attempt();
});

export class GoogleAdwordBot {

  private logger: GAB_Logger = GAB_Logger.getInstance();
  private comm: GAB_Communicator = GAB_Communicator.getInstance();
  public isStopped: boolean = false;
  private readonly PROFILE_DIR_PATH = app.getPath("appData") + "/" + app.getName() + "/profiles";

  private createBrowser = async (PROXY_MODE: "HMA" | "Proxy" | "None", PROXY: IProxy, locale = "en-US"): Promise<Browser> => {

    const args: string[] = [
      "--window-position=100,60",
      "--window-size=1280,800",
      `--lang=${locale}`,
      "--no-first-run",
      "--no-default-browser-check",
    ]

    if (PROXY_MODE === "Proxy") {
      const proxyString = `${PROXY.type}://${PROXY.host}:${PROXY.port}`;
      this.comm.sendToBotMainWindow({
        type: "STATISTICS",
        payload: { statType: "PROXY", statValue: proxyString }
      });
      args.push(`--proxy-server=${proxyString}`);
      args.push('--force-webrtc-ip-handling-policy=disable_non_proxied_udp');
      args.push('--webrtc-ip-handling-policy=disable_non_proxied_udp');
      args.push('--disable-quic');
      this.logger.info(`Using proxy: ${proxyString}`);
    }

    await this.updateDiskSpace();

    let child: ChildProcess | null = null;
    try {
      this.logger.info("Creating Browser...");

      let chromePath = app.getPath("exe")
        .replace("google-adword-bot.exe", "")
        + "resources/app.asar.unpacked/resources/chrome-win64/chrome.exe";

      if (!app.isPackaged) {
        chromePath = path.join(__dirname, '../../', 'resources', 'chrome-win64', 'chrome.exe');
        this.logger.info("Chrome Path for development: ", chromePath);
      }

      const port = await getFreePort();
      const launchArgs = [
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${this.PROFILE_DIR_PATH}`,
        ...args,
      ];

      child = spawn(chromePath, launchArgs, { stdio: 'ignore', windowsHide: false });
      child.on('error', (err) => log.error('Chrome spawn error:', err));

      await waitForCdp(port);
      const browser = await puppeteer.connect({
        browserURL: `http://127.0.0.1:${port}`,
        defaultViewport: null,
      });

      const originalClose = browser.close.bind(browser);
      browser.close = async () => {
        try {
          await Promise.race([originalClose(), new Promise((resolve) => setTimeout(resolve, 4000))]);
        } catch { /* ignore */ }
        try { if (child && !child.killed) child.kill(); } catch { /* ignore */ }
      };

      return browser;
    }
    catch (err) {
      try { if (child && !child.killed) child.kill(); } catch { /* ignore */ }
      log.error(err);
      const error = err as Error;
      throw new Error(`Browser Creation Failed! \nReason: ${error.message}`);
    }

  }

  getConfigs = async (): Promise<IConfig> => {
    try {

      this.logger.info("Getting Configs...");
      const config = await initiateConfigurations();
      this.logger.info("Configs Retrieved.");

      this.logger.info("Native browser mode active. External captcha solver plugins are disabled.");

      return config;
    }
    catch (err) {
      log.error(err);
      const error = err as Error;
      throw new Error(`Getting Configurations Failed! \nReason: ${error.message}`);
    }
  }

  runBot = async (
    { config }: { config: IConfig }, b: { browser: Browser | null }
  ) => {

    const {
      KEYWORDS,
      MOBILE_UAs,
      DESKTOP_UAs,
      SCREEN_RESOLUTIONS,
      GOOGLE_URL,
      PROXIES,
      IS_INCOGNITO_MODE,
      IS_CONVERT_TO_ENGLISH,
      IS_MOBILE,
      IS_IMAGES_DISABLED,
      BOT_SETTINGS
    } = config;

    const { minSeconds: MIN_DELAY, maxSeconds: MAX_DELAY,
      shoppingAds: IS_PRODUCT_ADS, keywordSequence,
      noOfRound, proxyMode, browserInfoScreenEnabled, serpScrollingEnabled,
      targetAllWebsites
      // browserBotDetectionPages, browserBotDetectionEnabled 
    } = BOT_SETTINGS;

    const browserEngine = String((BOT_SETTINGS as any).browserEngine || "chrome").toLowerCase();
    if (browserEngine === "camoufox") {
      await this.runCamoufoxCampaign(config);
      return;
    }

    this.logger.table({ config })
    const campaignId = uuidv4();

    this.comm.sendToBothWindows({
      type: "STATISTICS",
      payload: { statType: "CAMPAIGN_ID", statValue: campaignId }
    });

    let KEYWORD = "";
    const delay = new Delay()

    this.logger.success(`%cTotal No of Rounds: %c${noOfRound}`);
    this.logger.success(`%cTotal No of Keywords: %c${KEYWORDS.length}`);
    this.logger.success(`%cKeyword Sequence: %c${keywordSequence}`);
    this.logger.success(`%cShopping Ads: %c${IS_PRODUCT_ADS}`);
    this.logger.success(`%cMin Delay: %c${MIN_DELAY}`);
    this.logger.success(`%cMax Delay: %c${MAX_DELAY}`);
    this.logger.success(`%cIs Incognito Mode: %c${IS_INCOGNITO_MODE}`);
    this.logger.success(`%cIs Convert To English: %c${IS_CONVERT_TO_ENGLISH}`);
    this.logger.success(`%cIs Images Disabled: %c${IS_IMAGES_DISABLED}`);
    this.logger.success(`%cIs Mobile: %c${IS_MOBILE}`);
    this.logger.info(`Google URL: ${GOOGLE_URL}`);
    const persistentProfile = (BOT_SETTINGS as any).persistentProfile !== false;
    if (!persistentProfile) await this.cleanDirectory();
    const resetAdCookieLevel = String((BOT_SETTINGS as any).resetAdCookies || process.env.GAB_RESET_AD_COOKIES || "").toLowerCase();
    const solveCaptchaWithWhisper = (BOT_SETTINGS as any).solveCaptchaWithWhisper === true || process.env.GAB_WHISPER_CAPTCHA === "1";
    const browserScanCheckEnabled = (BOT_SETTINGS as any).browserScanCheck === true || process.env.GAB_BROWSERSCAN_CHECK === "1";
    const cooldownMin = Number((BOT_SETTINGS as any).cooldownMinSeconds ?? 0);
    const cooldownMax = Number((BOT_SETTINGS as any).cooldownMaxSeconds ?? 0);

    if (proxyMode === "Proxy") {
      let preflightOk = false;
      for (const proxy of PROXIES) {
        const geo = await lookupProxyGeo(proxy);
        if (geo && geo.query) {
          preflightOk = true;
          this.logger.info(`Proxy preflight OK: ${geo.query} (${geo.countryCode || "?"}) ${geo.timezone || ""}`);
          break;
        }
      }
      if (!preflightOk) {
        throw new Error("Proxy is empty, unreachable, or out of traffic. Please add or refill your proxies in the Proxies screen before starting.");
      }
    }
    const campaignSession = `gab${campaignId.replace(/-/g, '').slice(0, 12)}`;
    let activeProxy: IProxy | null = null;
    let blockRetries = 0;
    const MAX_BLOCK_RETRIES = 12;
    let i = 1;

    while (i <= noOfRound) {

      try {

        if (this.isStopped === true) break;

        const currentRoundStats = {
          campaignId,
          roundNo: i,
          website: "N/A",
          keyword: "N/A",
          clicked: false,
          proxy: "N/A",
          userAgent: "N/A",
          screenResolution: "N/A",
          isProductAds: IS_PRODUCT_ADS,
          error: "None",
          date: new Date()
        }

        this.logger.warn(`Starting Round: ${i}`);
        this.comm.sendToBothWindows({
          type: "STATISTICS",
          payload: { statType: "ROUND_NO", statValue: i }
        });
        this.comm.sendToBothWindows({
          type: "STATISTICS",
          payload: { statType: "TOTAL_ROUNDS", statValue: noOfRound }
        });

        if (!activeProxy) {
          const baseProxy = PROXIES[randomNum(0, PROXIES.length - 1)];
          activeProxy = buildSessionProxy(baseProxy, `${campaignSession}r${i}s${Math.floor(Math.random() * 100000)}`);
        }
        const PROXY = activeProxy;
        const personaProxy = proxyMode === "Proxy" ? PROXY : undefined;
        if (proxyMode === "Proxy") {
          currentRoundStats.proxy = `${PROXY.type}://${PROXY.host}:${PROXY.port}`;
          this.logger.warn("Using proxy mode.")
          this.logger.table({ SELECTED_PROXY: PROXY });
        }
        else if (proxyMode === "HMA") {
          this.logger.warn("Using HMA mode.")
          currentRoundStats.proxy = "HMA";
          this.logger.info("Running HMA IP Refresh Procedure...Please stop using mouse and keyboard until refreshed.");
          await handleHMAProcedure();
          this.logger.info("HMA IP Refreshed!");
        } else {
          this.logger.warn("Using no proxy mode.")
          currentRoundStats.proxy = "None";
        }

        if (!persistentProfile) await this.cleanDirectory();
        const proxyGeo = proxyMode === "Proxy" ? await lookupProxyGeo(PROXY) : null;
        if (proxyGeo) {
          this.logger.info(`Proxy exit: ${proxyGeo.query} (${proxyGeo.countryCode || proxyGeo.country || "?"}) tz=${proxyGeo.timezone || "?"} isp=${proxyGeo.isp || "?"}`);
        }
        const expectedCountryMatch = (PROXY.username || "").match(/__cr\.([a-zA-Z]{2})/);
        const expectedCountry = expectedCountryMatch ? expectedCountryMatch[1].toUpperCase() : "";
        if (proxyMode === "Proxy" && proxyGeo?.countryCode && expectedCountry && proxyGeo.countryCode.toUpperCase() !== expectedCountry) {
          throw new Error(`Proxy exit country mismatch: expected ${expectedCountry} got ${proxyGeo.countryCode}`);
        }
        const geo = resolveGeo(personaProxy, BOT_SETTINGS, proxyGeo);
        b.browser = await this.createBrowser(proxyMode, PROXY, geo.locale);

        this.logger.info("Created Browser...");
        this.comm.sendToBothWindows({
          type: "CONDITION",
          payload: "RUNNING"
        });

        if (keywordSequence === "Randomize") {
          this.logger.info("Randomizing Keyword...");
          KEYWORD = KEYWORDS[randomNum(0, KEYWORDS.length - 1)];
          this.logger.info(`Selected Keyword: ${KEYWORD}`);
          this.comm.sendToBotMainWindow({
            type: "STATISTICS",
            payload: { statType: "KEYWORD", statValue: KEYWORD }
          });
        }
        else if (keywordSequence === "Sequential") {
          this.logger.info("Sequential Keyword.");
          KEYWORD = KEYWORDS[i % KEYWORDS.length];
          this.logger.info(`Selected Keyword: ${KEYWORD}`);
          this.comm.sendToBotMainWindow({
            type: "STATISTICS",
            payload: { statType: "KEYWORD", statValue: KEYWORD }
          });
        } else throw new Error("Invalid Keyword Sequence Option.");
        currentRoundStats.keyword = KEYWORD;

        let page = {} as Page;

        const bot = new BotWorkFlow(b.browser, page);

        try {
          page = await bot.createTab(IS_INCOGNITO_MODE);
          page.setBypassCSP(false);
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Failed to create tab: \nReason: ${err.message}`);
        }

        try {
          await bot.closeBlankTab();
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Failed to close blank tab: \nReason: ${err.message}`);
        }

        try {
          if (proxyMode === "Proxy") {
            await bot.setProxyAuthentication(PROXY);
          } else this.logger.info(`Not checking proxy authentication in ${proxyMode} mode.`);
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Failed to set proxy authentication: \nReason: ${err.message}`);
        }

        try {
          await bot.disableImagesOnPage(IS_IMAGES_DISABLED);
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Failed to disable images: \nReason: ${err.message}`);
        }

        try {
          await bot.setMouseMovements();
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Failed to set mouse movements: \nReason: ${err.message}`);
        }

        try {
          const browserVersion = await b.browser.version();
          const persona = pickPersona({
            mobileUAs: MOBILE_UAs,
            desktopUAs: DESKTOP_UAs,
            screenResolutions: SCREEN_RESOLUTIONS,
            isMobile: IS_MOBILE,
            proxy: personaProxy,
            proxyGeo,
            botSettings: BOT_SETTINGS,
            browserVersion,
          });
          const fingerprintRotation = (BOT_SETTINGS as any).fingerprintRotation === true;
          currentRoundStats.userAgent = await bot.applyPersona(persona, browserVersion, fingerprintRotation);
          if (fingerprintRotation) this.logger.info("Fingerprint rotation: enabled (per-identity injected fingerprint).");
          currentRoundStats.screenResolution = `${persona.screenWidth}x${persona.screenHeight}`;
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Failed to apply browser persona: \nReason: ${err.message}`);
        }

        if (browserScanCheckEnabled) {
          try {
            await bot.runBrowserScanCheck();
          } catch (error) {
            this.logger.warn(`BrowserScan check failed: ${(error as Error).message}`);
          }
        }

        try {
          if (browserInfoScreenEnabled) {
            log.info("Browser Info Screen Enabled.");
            await bot.navigateToBrowserInfoPage();
          } else
            log.info("Browser Info Screen Disabled.");
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Failed to navigate to browser info page: \nReason: ${err.message}`);
        }

        // try {
        //   const pages = [
        //     "https://pixelscan.net/#what_website_see",
        //     "https://bot-detector.rebrowser.net",
        //     "https://www.browserscan.net/bot-detection",
        //     "https://bot.sannysoft.com",
        //     "https://fingerprint.com/products/bot-detection/"
        //   ];
        //   //  if (browserBotDetectionEnabled && browserBotDetectionPages?.length > 0) {
        //   log.info("Browser Bot Detection Pages Enabled.");
        //   await bot.navigateToBrowserBotDetectionPages(pages);
        //   // } else
        //   //  log.info("Browser Bot Detection Pages Disabled.");
        // } catch (error) {
        //   log.error(error);
        //   const err = error as Error;
        //   throw new Error(`Failed to navigate to browser detection pages: \nReason: ${err.message}`);
        // }

        try {
          await bot.navigateToGoogleSearchPage(GOOGLE_URL);
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Failed to navigate to Google search page: \nReason: ${err.message}`);
        }

        //await page.goto("https://2captcha.com/demo/recaptcha-v2")

        this.logger.warn("Checking Captchas and Modals.");
        await Promise.race([waitAndThrowErrorIfTimedOut(300, "Recaptcha timed out"), handleRecaptcha(page)]);
        await sleep(500 + Math.random() * 900);
        await handleModal(page);
        await sleep(400 + Math.random() * 700);
        await handleConsentForm(page);
        await sleep(400 + Math.random() * 700);
        await handleConvertToEnglish(page, IS_CONVERT_TO_ENGLISH);
        await sleep(400 + Math.random() * 700);
        await handleLocationModal(page);
        await sleep(400 + Math.random() * 800);

        try {
          await bot.searchGoogle(KEYWORD);
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Failed to search on Google: \nReason: ${err.message}`);
        }

        try {
          this.logger.info("Checking If Google SERP Page Blocked (fast check)...");
          await checkIfGoogleSERPpageBlocked(page, solveCaptchaWithWhisper);
          this.logger.info("Google SERP page is not blocked (fast check).");
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Google SERP page blocked: \nReason: ${err.message}`);
        }

        this.logger.warn("Checking Captchas and Modals Again.");
        // await handleRecaptcha(page);
        await sleep(400 + Math.random() * 800);
        await Promise.race([waitAndThrowErrorIfTimedOut(300, "Recaptcha timed out"), handleRecaptcha(page)]);
        await sleep(400 + Math.random() * 800);
        await handleModal(page);
        await sleep(400 + Math.random() * 800);
        await handleConsentForm(page);
        await sleep(400 + Math.random() * 800);
        await handleConvertToEnglish(page, IS_CONVERT_TO_ENGLISH);
        await sleep(400 + Math.random() * 800);
        await handleLocationModal(page);
        await sleep(400 + Math.random() * 800);

        try {
          this.logger.info("Checking If Google SERP Page Blocked...");
          await checkIfGoogleSERPpageBlocked(page, solveCaptchaWithWhisper);
          this.logger.info("Google SERP page is not blocked.");
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Google SERP page blocked: \nReason: ${err.message}`);
        }

        try {
          if (serpScrollingEnabled) {
            await bot.scrollGoogleSearchPage()
          } else {
            this.logger.info("Google SERP page scrolling is disabled.");
          }
        } catch (error) {
          log.error(error);
          const err = error as Error;
          throw new Error(`Failed to scroll Google search page: \nReason: ${err.message}`);
        }

        const adsWorkFlow = new AdsWorkFlow(config, this.logger);

        if (await adsWorkFlow.adsExists(page)) {

          if (targetAllWebsites) {
            this.logger.warn("Targeting All Websites Ads.");
          } else {
            this.logger.warn("Targeting Selected Websites Ads.");
          }

          const { foundAds, notFoundAds, websitesThatDontHaveAds } = targetAllWebsites ? await adsWorkFlow.getAllWebsitesAds(page) :
            await adsWorkFlow.getTargetedWebsitesAds(page);

          this.logger.success(`%cTarget ADs Detected: %c${foundAds.length}`);
          this.logger.failed(`%cNon Target ADs Detected: %c${notFoundAds.length}`);

          const maxClicksRaw = Number((BOT_SETTINGS as any).maxClicksPerRound);
          const maxClicksPerRound = Number.isFinite(maxClicksRaw) && maxClicksRaw > 0 ? maxClicksRaw : foundAds.length;
          const adsToClick = foundAds.slice(0, maxClicksPerRound);
          if (foundAds.length > adsToClick.length) {
            this.logger.warn(`Limiting clicks this round to ${adsToClick.length} of ${foundAds.length} found ads (maxClicksPerRound).`);
          }

          for (const { website, index } of adsToClick) {

            currentRoundStats.date = new Date();

            try {
              this.logger.info(`Targeting Ad: ${website} at index: ${index}`);
              const targetAdRepeat = await adsWorkFlow.clickAd(index, website, page);
              await delay.wait(randomNum(MIN_DELAY, MAX_DELAY));
              if (process.env.GAB_DEBUG_STYLES === "1") {
                await evaluateWrapper(targetAdRepeat, `e => e.style.setProperty("background", "#63ed63", "important")`, "")
              }
              await centerAndBorder(targetAdRepeat, { style: "solid", color: "#63ed63", width: 10 });
              await delay.wait(randomNum(MIN_DELAY, MAX_DELAY));
              this.logger.info(`Successfully Clicked Ad: ${website}`)
              currentRoundStats.website = website;
              currentRoundStats.clicked = true;
              currentRoundStats.error = "None";
            }

            catch (error) {
              const err = error as Error;
              log.error(error)
              this.logger.error("Error occured during click procedure for ad: " + website);
              this.logger.error(err.message);
              await delay.wait(5);

              currentRoundStats.website = website;
              currentRoundStats.clicked = false;
              currentRoundStats.error = `Error occured during click procedure for AD "${website}". Reason: ${err.message}`;

              const pages = await b.browser.pages();
              this.logger.info(`Tabs Opened: ${pages.length} and primary page URL: ${page.url()}`);

              if (pages.length > 1) {
                this.logger.info("Closing extra tab.")
                await pages[1].close();
              }

              if (!page.url().includes("search")) {
                this.logger.info("Going Back.")
                await page.goBack();
              }

            }

            finally {
              this.logger.table({ Round_Stats: currentRoundStats });
              try {
                const clickStat = await ClickStats.create(currentRoundStats)
                this.comm.sendToBotMainWindow({
                  type: "CLICK_STATS",
                  payload: {
                    clickStats: [clickStat.toJSON()]
                  }
                })
                this.logger.info("Successfully saved stats.")
              } catch (error) {
                log.error(error);
                const err = error as Error;
                this.logger.warn(`Failed to save click stats: \nReason: ${err.message}`);
              }
            }

          }

          for (const website of websitesThatDontHaveAds) {

            currentRoundStats.date = new Date();

            await delay.wait(1);
            this.logger.info(`Website ${website} doesn't have ads.`);
            currentRoundStats.website = website;
            currentRoundStats.clicked = false;
            currentRoundStats.error = "0 ADs Found For This Website.";
            try {
              const clickStat = await ClickStats.create(currentRoundStats)
              this.comm.sendToBotMainWindow({
                type: "CLICK_STATS",
                payload: {
                  clickStats: [clickStat.toJSON()]
                }
              })
              this.logger.info("Successfully saved stats for 0 ads website.")
            } catch (error) {
              log.error(error);
              const err = error as Error;
              this.logger.warn(`Failed to save click stats for 0 ads website: \nReason: ${err.message}`);
            }

          }

        } else {
          this.logger.info(`No ${IS_PRODUCT_ADS ? "Product" : "Text"} Ads Found`);
          currentRoundStats.clicked = false;
          currentRoundStats.error = "0 Page ADs";
          this.logger.table({ Round_Stats: currentRoundStats });
          try {
            const clickStat = await ClickStats.create(currentRoundStats)
            this.comm.sendToBotMainWindow({
              type: "CLICK_STATS",
              payload: {
                clickStats: [clickStat.toJSON()]
              }
            })
            this.logger.info("Successfully saved stats for 0 ads in page.")
          } catch (error) {
            log.error(error);
            const err = error as Error;
            this.logger.warn(`Failed to save click stats for 0 ads in page: \nReason: ${err.message}`);
          }
        }

        this.logger.info(`Round ${i} Completed.`);
        if ((resetAdCookieLevel === "nid" || resetAdCookieLevel === "light" || resetAdCookieLevel === "full") && persistentProfile) {
          try {
            const deletedCount = await resetAdCookies(page, resetAdCookieLevel as any);
            this.logger.info(`Reset ad cookies (${resetAdCookieLevel}): deleted ${deletedCount} cookie(s).`);
          } catch (error) {
            this.logger.warn(`Failed to reset ad cookies: ${(error as Error).message}`);
          }
        }
        this.logger.info('Closing Browser.')

        await b.browser.close();
        this.logger.info('Browser Closed.')
        b.browser = null;

      } catch (error) {
        const err = error as Error;
        const errMsg = err.message || "";
        const isRetryable = /blocked by google|blocked with error code|blocked without error code|unusual traffic|\/sorry|not a robot|country mismatch|timeout|waiting failed|failed to search on google|failed to navigate to google|err_|net::/i.test(errMsg);
        if (isRetryable && proxyMode === "Proxy" && blockRetries < MAX_BLOCK_RETRIES && this.isStopped === false) {
          blockRetries++;
          this.logger.warn(`Google blocked exit IP. Rotating proxy session and retrying (${blockRetries}/${MAX_BLOCK_RETRIES})...`);
          if (b.browser) {
            const pauseBeforeClose = 4 + Math.floor(Math.random() * 3);
            this.logger.info(`Waiting ${pauseBeforeClose}s before closing the blocked browser...`);
            await delay.wait(pauseBeforeClose);
          }
          try { await b.browser?.close(); } catch { /* ignore */ }
          b.browser = null;
          await this.cleanDirectory();
          const baseProxy = PROXIES[randomNum(0, PROXIES.length - 1)];
          activeProxy = buildSessionProxy(baseProxy, `${campaignSession}r${i}retry${blockRetries}${Math.floor(Math.random() * 100000)}`);
          await sleep(errMsg.toLowerCase().includes('country mismatch') ? 2500 + blockRetries * 400 : 800 + blockRetries * 250);
          continue;
        }
        if (this.isStopped === false) {
          log.error(error);
          this.logger.error(`Error in round ${i}: \nReason: ${err.message}`);
          try {
            const clickStat = await ClickStats.create({
              campaignId,
              roundNo: i,
              website: "N/A",
              keyword: "N/A",
              clicked: false,
              proxy: "N/A",
              userAgent: "N/A",
              screenResolution: "N/A",
              isProductAds: IS_PRODUCT_ADS,
              error: `Round Crashed! ${err.message}`,
              date: new Date()
            })
            this.comm.sendToBotMainWindow({
              type: "CLICK_STATS",
              payload: {
                clickStats: [clickStat.toJSON()]
              }
            })
            this.logger.info("Successfully saved stats for round crashed.")
            await b.browser?.close();
            this.logger.info('Browser Closed.')
            b.browser = null;
          } catch (error) {
            log.error(error);
            const err = error as Error;
            this.logger.warn(`Failed to save click stats for round crashed: \nReason: ${err.message}`);
          }
        } else {
          this.logger.warn("Gracefully stopped.");
        }
      }

      if (!persistentProfile) {
        await this.cleanDirectory();
        activeProxy = null;
      }
      await this.updateDiskSpace();
      blockRetries = 0;
      i++;
      if (i <= noOfRound && !this.isStopped && Number.isFinite(cooldownMax) && cooldownMax > 0) {
        const cdSeconds = randomNum(Math.max(0, cooldownMin), Math.max(cooldownMin, cooldownMax));
        this.logger.info(`Cooldown: waiting ${cdSeconds} seconds before next round...`);
        await delay.wait(cdSeconds);
      }

    } //END ROUND LOOP

    this.logger.info("All Rounds Completed.");
    //DEBUG
    //await delay.wait(1600);
  }

  private runCamoufoxCampaign = async (config: IConfig) => {
    const {
      KEYWORDS,
      GOOGLE_URL,
      PROXIES,
      WEBSITES,
      BOT_SETTINGS
    } = config;
    const {
      minSeconds: MIN_DELAY,
      maxSeconds: MAX_DELAY,
      shoppingAds: IS_PRODUCT_ADS,
      keywordSequence,
      noOfRound,
      proxyMode,
      serpScrollingEnabled,
      targetAllWebsites
    } = BOT_SETTINGS;

    this.logger.table({ config });
    resetCamoufoxRunnerStop();
    const campaignId = uuidv4();
    this.comm.sendToBothWindows({
      type: "STATISTICS",
      payload: { statType: "CAMPAIGN_ID", statValue: campaignId }
    });
    this.logger.success(`%cBrowser Engine: %cCamoufox`);
    this.logger.success(`%cTotal No of Rounds: %c${noOfRound}`);
    this.logger.success(`%cTotal No of Keywords: %c${KEYWORDS.length}`);
    this.logger.success(`%cKeyword Sequence: %c${keywordSequence}`);
    this.logger.success(`%cShopping Ads: %c${IS_PRODUCT_ADS}`);
    this.logger.info(`Google URL: ${GOOGLE_URL}`);

    const delay = new Delay();
    const solveCaptchaWithWhisper = (BOT_SETTINGS as any).solveCaptchaWithWhisper === true || process.env.GAB_WHISPER_CAPTCHA === "1";
    const browserScanCheckEnabled = (BOT_SETTINGS as any).browserScanCheck === true || process.env.GAB_BROWSERSCAN_CHECK === "1";
    const markAdEnabled = (BOT_SETTINGS as any).markAd === true || process.env.GAB_CAMOUFOX_MARK_AD === "1";
    const cooldownMin = Number((BOT_SETTINGS as any).cooldownMinSeconds ?? 0);
    const cooldownMax = Number((BOT_SETTINGS as any).cooldownMaxSeconds ?? 0);

    if (proxyMode === "Proxy") {
      let preflightOk = false;
      for (const proxy of PROXIES) {
        const geo = await lookupProxyGeo(proxy);
        if (geo && geo.query) {
          preflightOk = true;
          this.logger.info(`Proxy preflight OK: ${geo.query} (${geo.countryCode || "?"}) ${geo.timezone || ""}`);
          break;
        }
      }
      if (!preflightOk) {
        throw new Error("Proxy is empty, unreachable, or out of traffic. Please add or refill your proxies in the Proxies screen before starting.");
      }
    }

    const campaignSession = `gabcf${campaignId.replace(/-/g, '').slice(0, 10)}`;
    const recordingsRoot = path.join(app.getPath('appData'), app.getName(), 'recordings', campaignId);
    const MAX_BLOCK_RETRIES = 12;
    let activeProxy: IProxy | null = null;
    let blockRetries = 0;
    let i = 1;

    const saveStats = async (stats: any) => {
      try {
        this.logger.table({ Round_Stats: stats });
        const clickStat = await ClickStats.create(stats);
        this.comm.sendToBotMainWindow({
          type: "CLICK_STATS",
          payload: { clickStats: [clickStat.toJSON()] }
        });
        this.logger.info("Successfully saved stats.");
      } catch (error) {
        log.error(error);
        this.logger.warn(`Failed to save click stats: \nReason: ${(error as Error).message}`);
      }
    };

    while (i <= noOfRound) {
      if (this.isStopped === true) break;

      const currentRoundStats: any = {
        campaignId,
        roundNo: i,
        website: "N/A",
        keyword: "N/A",
        clicked: false,
        proxy: "N/A",
        userAgent: "N/A",
        screenResolution: "N/A",
        isProductAds: IS_PRODUCT_ADS,
        error: "None",
        date: new Date()
      };

      try {
        this.logger.warn(`Starting Round: ${i}`);
        this.comm.sendToBothWindows({ type: "STATISTICS", payload: { statType: "ROUND_NO", statValue: i } });
        this.comm.sendToBothWindows({ type: "STATISTICS", payload: { statType: "TOTAL_ROUNDS", statValue: noOfRound } });

        if (!activeProxy) {
          const baseProxy = PROXIES[randomNum(0, PROXIES.length - 1)];
          activeProxy = buildSessionProxy(baseProxy, `${campaignSession}r${i}s${Math.floor(Math.random() * 100000)}`);
        }
        let PROXY: IProxy | null = null;
        if (proxyMode === "Proxy") {
          PROXY = activeProxy;
          currentRoundStats.proxy = `${PROXY.type}://${PROXY.host}:${PROXY.port}`;
          this.logger.warn("Using proxy mode.");
          this.logger.table({ SELECTED_PROXY: PROXY });
        } else if (proxyMode === "HMA") {
          this.logger.warn("Using HMA mode.");
          currentRoundStats.proxy = "HMA";
          this.logger.info("Running HMA IP Refresh Procedure...");
          await handleHMAProcedure();
          this.logger.info("HMA IP Refreshed!");
        } else {
          this.logger.warn("Using no proxy mode.");
          currentRoundStats.proxy = "None";
        }

        const proxyGeo = proxyMode === "Proxy" && PROXY ? await lookupProxyGeo(PROXY) : null;
        if (proxyGeo) {
          this.logger.info(`Proxy exit: ${proxyGeo.query} (${proxyGeo.countryCode || proxyGeo.country || "?"}) tz=${proxyGeo.timezone || "?"} isp=${proxyGeo.isp || "?"}`);
        }
        const expectedCountryMatch = (PROXY?.username || "").match(/__cr\.([a-zA-Z]{2})/);
        const expectedCountry = expectedCountryMatch ? expectedCountryMatch[1].toUpperCase() : "";
        if (proxyMode === "Proxy" && proxyGeo?.countryCode && expectedCountry && proxyGeo.countryCode.toUpperCase() !== expectedCountry) {
          throw new Error(`Proxy exit country mismatch: expected ${expectedCountry} got ${proxyGeo.countryCode}`);
        }
        const geo = resolveGeo(proxyMode === "Proxy" && PROXY ? PROXY : undefined, BOT_SETTINGS, proxyGeo);

        let KEYWORD = "";
        if (keywordSequence === "Randomize") {
          KEYWORD = KEYWORDS[randomNum(0, KEYWORDS.length - 1)];
        } else if (keywordSequence === "Sequential") {
          KEYWORD = KEYWORDS[i % KEYWORDS.length];
        } else throw new Error("Invalid Keyword Sequence Option.");
        currentRoundStats.keyword = KEYWORD;
        this.logger.info(`Selected Keyword: ${KEYWORD}`);
        this.comm.sendToBotMainWindow({
          type: "STATISTICS",
          payload: { statType: "KEYWORD", statValue: KEYWORD }
        });

        this.comm.sendToBothWindows({ type: "CONDITION", payload: "RUNNING" });

        const result = await runCamoufoxRound({
          proxy: PROXY ? {
            type: PROXY.type,
            host: PROXY.host,
            port: PROXY.port,
            username: PROXY.username,
            password: PROXY.password
          } : null,
          searchEngine: GOOGLE_URL,
          keyword: KEYWORD,
          websites: WEBSITES,
          targetAllWebsites,
          locale: geo.locale,
          browserScanCheck: browserScanCheckEnabled,
          solveCaptchaWithWhisper,
          serpScrolling: serpScrollingEnabled,
          markAd: markAdEnabled,
          minDelay: MIN_DELAY,
          maxDelay: MAX_DELAY,
          videoDir: path.join(recordingsRoot, `round-${i}`),
          videoFileName: `round-${i}.webm`
        }, (message) => {
          if (message.startsWith("CLICK_TRACKING")) {
            this.logger.success(`Camoufox ${message}`);
          } else {
            this.logger.info(`[Camoufox] ${message}`);
          }
        });

        if (result.userAgent) currentRoundStats.userAgent = result.userAgent;
        if (result.screenResolution && result.screenResolution !== "N/A") currentRoundStats.screenResolution = result.screenResolution;
        if (result.browserScanVerdict) this.logger.info(`BrowserScan verdict: ${result.browserScanVerdict}`);
        if (result.videoPaths?.length) this.logger.success(`Camoufox video saved: ${result.videoPaths.join(', ')}`);
        this.logger.info(`Camoufox exit info: tz=${result.timezone || "?"} lang=${result.locale || "?"} visibleAds=${result.visibleAds?.length || 0}`);

        const isRetryableStatus = result.status === "blocked" || result.status === "signin_wall" || result.status === "error";
        if (isRetryableStatus) {
          const reason = result.error || result.status;
          if (this.isStopped) {
            this.logger.warn("Stopped by user.");
          } else if (proxyMode === "Proxy" && blockRetries < MAX_BLOCK_RETRIES) {
            blockRetries++;
            this.logger.warn(`Camoufox round blocked/failed (${reason}). Rotating proxy session and retrying (${blockRetries}/${MAX_BLOCK_RETRIES})...`);
            const baseProxy = PROXIES[randomNum(0, PROXIES.length - 1)];
            activeProxy = buildSessionProxy(baseProxy, `${campaignSession}r${i}retry${blockRetries}${Math.floor(Math.random() * 100000)}`);
            await sleep(reason.toLowerCase().includes("country mismatch") ? 2500 + blockRetries * 400 : 800 + blockRetries * 250);
            continue;
          } else {
            this.logger.error(`Camoufox round failed: ${reason}`);
            currentRoundStats.clicked = false;
            currentRoundStats.error = `Round Crashed! ${reason}`;
            await saveStats(currentRoundStats);
          }
        } else if (result.status === "no_ads") {
          this.logger.info(`No ${IS_PRODUCT_ADS ? "Product" : "Text"} Ads Found (Camoufox)`);
          currentRoundStats.clicked = false;
          currentRoundStats.error = "0 Page ADs";
          await saveStats(currentRoundStats);
        } else if (result.status === "no_target_ad") {
          this.logger.info(`Website ${result.website} doesn't have ads (Camoufox).`);
          currentRoundStats.website = result.website || (WEBSITES[0] || "N/A");
          currentRoundStats.clicked = false;
          currentRoundStats.error = "0 ADs Found For This Website.";
          await saveStats(currentRoundStats);
        } else if (result.status === "clicked") {
          currentRoundStats.website = result.website;
          currentRoundStats.clicked = true;
          currentRoundStats.error = "None";
          this.logger.info(`Successfully Clicked Ad: ${result.website}`);
          this.logger.info(`Camoufox click URL: ${result.landingUrl}`);
          this.logger.info(`Camoufox click tracking: hasGclid=${result.hasGclid} aclk=${result.aclkRequests} conversion=${result.conversionRequests} total=${result.totalTracked}`);
          await delay.wait(randomNum(MIN_DELAY, MAX_DELAY));
          await saveStats(currentRoundStats);
        }

        this.logger.info(`Round ${i} Completed.`);
      } catch (error) {
        const err = error as Error;
        const errMsg = err.message || "";
        const isRetryable = /blocked by google|blocked with error code|blocked without error code|unusual traffic|\/sorry|not a robot|country mismatch|timeout|waiting failed|err_|net::/i.test(errMsg);
        if (isRetryable && proxyMode === "Proxy" && blockRetries < MAX_BLOCK_RETRIES && this.isStopped === false) {
          blockRetries++;
          this.logger.warn(`Camoufox error (${errMsg}). Rotating proxy session and retrying (${blockRetries}/${MAX_BLOCK_RETRIES})...`);
          const baseProxy = PROXIES[randomNum(0, PROXIES.length - 1)];
          activeProxy = buildSessionProxy(baseProxy, `${campaignSession}r${i}retry${blockRetries}${Math.floor(Math.random() * 100000)}`);
          await sleep(errMsg.toLowerCase().includes('country mismatch') ? 2500 + blockRetries * 400 : 800 + blockRetries * 250);
          continue;
        }
        if (this.isStopped === false) {
          log.error(error);
          this.logger.error(`Error in round ${i}: \nReason: ${err.message}`);
          currentRoundStats.clicked = false;
          currentRoundStats.error = `Round Crashed! ${err.message}`;
          await saveStats(currentRoundStats);
        } else {
          this.logger.warn("Gracefully stopped.");
        }
      }

      await this.updateDiskSpace();
      blockRetries = 0;
      activeProxy = null;
      i++;
      if (i <= noOfRound && !this.isStopped && Number.isFinite(cooldownMax) && cooldownMax > 0) {
        const cdSeconds = randomNum(Math.max(0, cooldownMin), Math.max(cooldownMin, cooldownMax));
        this.logger.info(`Cooldown: waiting ${cdSeconds} seconds before next round...`);
        await delay.wait(cdSeconds);
      }
    }

    this.logger.info("All Rounds Completed.");
  }

  async cleanDirectory() {
    try {

      this.logger.info("Cleaning directory...")
      const delay = new Delay();
      await delay.wait(1);

      await fse.emptyDir(this.PROFILE_DIR_PATH);
      this.logger.info("Profile directory cleaned.")
    }
    catch (error) {
      log.error(error);
      const err = error as Error;
      this.logger.warn(`Error cleaning profile directory: \nReason: ${err.message}`);
    }
  }

  async updateDiskSpace() {
    try {
      this.comm.sendToBothWindows({
        type: "INIT_DATA",
        payload: {
          dataType: "DISK_SPACE",
          dataValue: await getDiskSpace()
        }
      })
      this.logger.info("Successfully updated disk space.")
    } catch (error) {
      log.error(error);
      const err = error as Error;
      this.logger.warn(`Failed to update disk space: \nReason: ${err.message}`);
    }
  }

}