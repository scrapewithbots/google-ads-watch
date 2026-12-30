import { Page } from "puppeteer";
import { exec } from 'child_process';
import { existsSync } from 'fs';
import { app } from 'electron';
import { centerAndBorder, evaluateWrapper, getElementByXpath, isElementExistsByXpath } from "./util";
import { GAB_Logger } from "../logger/logs";
import { Delay } from "./delay";
import { solveGoogleCaptcha } from "./captchaSolver";

const handleRecaptcha = async (page: Page) => {

    try {
        const logger = GAB_Logger.getInstance()
        logger.info("Checking For Recaptcha...");

        if (typeof (page as any).findRecaptchas !== "function") {
            logger.warn("Captcha solver plugin is not enabled. Skipping automated captcha check.");
            return;
        }

        const recaptcha_exists = await (page as any).findRecaptchas()

        if (recaptcha_exists.captchas.length > 0) {
            logger.warn("Recaptcha Detected! Solving...");
            const { solved, error } = await (page as any).solveRecaptchas()
            //console.log({ captchas, filtered, solutions, solved, error })
            if (error) {
                throw new Error(error.error);
            }
            if (solved[0].isSolved) {
                logger.info("Recaptcha Solved!");
            } else {
                throw new Error("Recaptcha could not be solved for unknown reason!");
            }
        } else
            logger.info("No Recaptcha Detected!");

    } catch (error: unknown) {
        const logger = GAB_Logger.getInstance()
        const err = error as Error;
        console.error(error)
        logger.error(err.message)
        throw new Error(`Failed To Solve Recaptcha: \nReason: ${err.message}`);
    }
}

const handleModal = async (page: Page) => {
    try {
        const logger = GAB_Logger.getInstance()
        logger.info("Checking For Modals...");
        const delay = new Delay();

        logger.info("Checking for mobile modal!");
        if (await isElementExistsByXpath("((//div[@aria-modal]//div[2]//div[@role])//parent::button)[1]", page)) {
            //old xpath
            //(//div[@aria-modal]//button [not(@role)])[last()]
            //new xpath
            //((//div[@aria-modal]//div[2]//div[@role])//parent::button)[1]
            logger.info("Mobile Modal Detected! Closing...");
            const modal = await getElementByXpath("((//div[@aria-modal]//div[2]//div[@role])//parent::button)[1]", page);
            await centerAndBorder(modal, { style: "solid", color: "#63ed63", width: 10 });
            await delay.wait(5);
            await modal.click();
            logger.info("Mobile Modal Clicked and Closed!");
            return;

        } else logger.info("No Mobile Modal Detected!");

        logger.info("Checking for desktop modal!");
        const desktopModalXpath = "(//div[@aria-modal]//button [not(@role)])[last()]"
        if (await isElementExistsByXpath(desktopModalXpath, page)) {
            logger.info("Desktop Modal Detected! Checking visibility...");
            try {
                //await page.waitForSelector(`xpath/${desktopModalXpath}`, { visible: true, timeout: 5000 })
                //await page.waitForXPath(desktopModalXpath, { visible: true, timeout: 5000 })
                await page.waitForSelector(`xpath/${desktopModalXpath}`, { visible: true, timeout: 5000 });
                logger.info("Modal is visible. Clicking...");
            } catch (error) {
                logger.info("Modal is not visible. Aborting click.");
                return
            }
            const modal = await getElementByXpath(desktopModalXpath, page);
            await centerAndBorder(modal, { style: "solid", color: "#63ed63", width: 10 });
            await delay.wait(5);
            await modal.click();
            logger.info("Desktop Modal Clicked and Closed!");
            try {
                logger.info("Desktop Modal Backup Clicked performed and Closed!");
                await modal.click();
            } catch (error) { }
            return;

        } else logger.info("No Desktop Modal Detected!");

    } catch (error: unknown) {
        const logger = GAB_Logger.getInstance()
        const err = error as Error;
        console.error(error)
        logger.error(err.message)
        throw new Error(`Failed To Close Modal: \nReason: ${err.message}`);
    }
}


const handleLocationModal = async (page: Page) => {
    try {
        const logger = GAB_Logger.getInstance()
        logger.info("Checking For Location Modal...");
        if (await isElementExistsByXpath("(//update-location/parent::div//parent::div//g-raised-button)[2]", page)) {
            logger.info("Location Modal Detected! Closing...");
            const modal = await getElementByXpath("(//update-location/parent::div//parent::div//g-raised-button)[2]", page);
            logger.info("Clicking Close Button...");
            await modal.click()
            logger.info("Location Modal Closed!");
        } else logger.info("No Location Modal Detected!");
    } catch (error: unknown) {
        const logger = GAB_Logger.getInstance()
        const err = error as Error;
        console.error(error)
        logger.error(err.message)
        throw new Error(`Failed To Close Location Modal: \nReason: ${err.message}`);
    }
}

const handleConsentForm = async (page: Page) => {
    try {
        const logger = GAB_Logger.getInstance()
        logger.info("Checking For Consent Form...");
        if (await isElementExistsByXpath("//form[@action='https://consent.google.com/save' and @method='POST']", page)) {
            logger.info("Consent Form Detected! Closing...");
            const modal = await getElementByXpath("(//form[@action='https://consent.google.com/save' and @method='POST']//input[@type='submit'])[1]", page);
            logger.info("Clicking Close Button and Waiting For Navigation...");
            await Promise.all([
                modal.click(),
                page.waitForNavigation({ waitUntil: "load" })
            ]);
            logger.info("Consent Form Closed!");
            return;
        }
        // Newer Google consent dialog ("Before you continue to Google") with Accept all / Reject all buttons
        const consentBtnHandle = await page.evaluateHandle(() => {
            const buttons = Array.from(document.querySelectorAll('button, a[role="button"]'));
            const match = buttons.find((b) => /accept all|reject all|i agree/i.test(((b as HTMLElement).innerText || '').trim()));
            return match || null;
        }).catch(() => null);
        const consentEl = consentBtnHandle ? consentBtnHandle.asElement() : null;
        if (consentEl) {
            logger.info("New consent dialog detected! Clicking consent button...");
            await Promise.all([
                (consentEl as any).click().catch(() => { /* ignore */ }),
                page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 15000 }).catch(() => { /* ignore */ }),
            ]);
            await new Promise((resolve) => setTimeout(resolve, 1200));
            logger.info("New consent dialog handled.");
        } else {
            logger.info("No Consent Form Detected!");
        }
    } catch (error: unknown) {
        const logger = GAB_Logger.getInstance()
        const err = error as Error;
        console.error(error)
        logger.error(err.message)
        throw new Error(`Failed To Close Consent Form: \nReason: ${err.message}`);
    }
}

const handleConvertToEnglish = async (page: Page, click: boolean) => {
    try {
        const logger = GAB_Logger.getInstance()
        logger.info("Checking For Convert To English Pop Up...");
        if (await isElementExistsByXpath("//a[text()='Change to English']", page)) {

            logger.info("Convert To English Pop Up Detected!...");

            if (click) {
                const modal = await getElementByXpath("//a[text()='Change to English']", page);
                logger.info("Clicking Close Button and Waiting For Navigation...");
                await Promise.all([
                    modal.click(),
                    page.waitForNavigation({ waitUntil: "load" })
                ]);
                logger.info("Convert To English Pop Up Closed!");
            }
            else {
                logger.info("Convert To English Pop Up Detected! But Not Clicking!");
            }

        } else logger.info("No Convert To English Pop Up Detected!");
    } catch (error) {
        const logger = GAB_Logger.getInstance()
        const err = error as Error;
        console.error(error)
        logger.error(err.message)
        throw new Error(`Failed To Close Convert To English Pop Up: \nReason: ${err.message}`);
    }

}

const handleHMAProcedure = async () => {

    const HMA_FILEPATH = app.getPath("appData") + "/" + app.getName() + "/HMA.exe";
    const WINAPP_DRIVER_PATH = "C:/Program Files (x86)/Windows Application Driver/WinAppDriver.exe";

    if (!existsSync(HMA_FILEPATH)) {
        throw new Error(`HMA controller file not found at: ${HMA_FILEPATH}`);
    }

    if (!existsSync(WINAPP_DRIVER_PATH)) {
        throw new Error(`WinAppDriver.exe not found at: ${WINAPP_DRIVER_PATH}`);
    }

    await refreshHMAIP(HMA_FILEPATH);
}

const refreshHMAIP = (HMA_FILEPATH: string): Promise<void> => {
    return new Promise((resolve) => {
        exec(`${HMA_FILEPATH} "refresh"`, () => {
            resolve();
            // if (err) {
            //   console.log(`Critical Error Occured:  ${err.message}`);
            //   reject(err);
            //   return;
            // }

            // if (stderr) {
            //   console.log(`Error Occured:  ${stderr}`);
            //   reject(stderr);
            //   return;
            // }

            // console.log(`Output: ${stdout}`);
            // resolve();
        });
    })
}

const checkIfGoogleSERPpageBlocked = async (page: Page, solveCaptcha = false) => {

    const currentUrl = page.url();
    if (currentUrl.includes('/sorry/') || currentUrl.includes('/sorry?')) {
        const logger = GAB_Logger.getInstance()
        const bodyText = await page.evaluate(() => document.body?.textContent || "").catch(() => "");
        const delay = new Delay();
        logger.warn("Google /sorry block page detected.");
        if (solveCaptcha) {
            logger.info("Attempting Whisper captcha solve...");
            const solved = await solveGoogleCaptcha(page);
            if (solved) {
                logger.info("Whisper captcha solve succeeded; continuing on search page.");
                return;
            }
            logger.warn("Whisper captcha solve failed.");
        }
        await delay.wait(1);
        throw new Error(`Blocked by Google /sorry page. Content: ${bodyText.slice(0, 500)}`);
    }

    const signInWallText = await evaluateWrapper(page, `() => document.body ? document.body.textContent : ""`, "").catch(() => "") as string;
    if (/sign in to continue|verify you.?re a human|see more results/i.test(signInWallText || "")) {
        const logger = GAB_Logger.getInstance()
        logger.warn("Google sign-in wall detected (requires Google sign-in to continue).");
        throw new Error(`Blocked by Google sign-in wall: ${(signInWallText || "").slice(0, 300)}`);
    }

    const modernBlockText = await evaluateWrapper(page, `() => document.body ? document.body.textContent : ""`, "").catch(() => "") as string;
    const lower = (modernBlockText || "").toLowerCase();
    if (lower.includes("unusual traffic") || lower.includes("our systems have detected") || lower.includes("automated queries") || lower.includes("not a robot")) {
        const logger = GAB_Logger.getInstance()
        const delay = new Delay();
        logger.warn("Google unusual traffic / captcha page detected.");
        await delay.wait(1);
        throw new Error(`Blocked by Google unusual traffic page. Content: ${(modernBlockText || "").slice(0, 500)}`);
    }

    const isBlocked = await page.$('#infoDiv0');
    if (isBlocked) {
        const logger = GAB_Logger.getInstance()
        logger.warn("Google SERP page blocked without error code!");
        const blockedMessage = await page.$eval('#infoDiv0', (el) => el.textContent);
        const delay = new Delay();
        await delay.wait(1);
        throw new Error(`Blocked without error code. Blocked content: ${blockedMessage}`);
    }

    const isBlocked2 = await isElementExistsByXpath(`//ins[text() = "That’s an error."]`, page);
    if (isBlocked2) {
        const logger = GAB_Logger.getInstance()
        logger.warn("Google SERP Page blocked with error code!");
        const blockedMessage = await evaluateWrapper(page, `() => document.body.textContent`, '');
        //const blockedMessage = await page.evaluate(() => document.body.textContent);
        const delay = new Delay();
        await delay.wait(1);
        throw new Error(`Blocked with error code. Blocked content: ${blockedMessage}`);
    }

}

export {
    handleRecaptcha, handleModal,
    handleConsentForm, handleConvertToEnglish,
    handleHMAProcedure, checkIfGoogleSERPpageBlocked,
    handleLocationModal
}