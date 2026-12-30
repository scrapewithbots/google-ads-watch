import { ElementHandle, Page } from "puppeteer";
import { GAB_Logger } from "../logger/logs";

interface ICenterAndBorderOptions {
    style: "solid" | "dotted",
    color: "#63ed63" | "blue" | "red",
    width: number
}

const debugElement = async (e: ElementHandle) => {
    const logger = GAB_Logger.getInstance();
    logger.info("Text: ", await evaluateWrapper(e, `e => e.textContent`, ""))
    logger.info("Class: ", await evaluateWrapper(e, `e => e.classList`, ""))
    await evaluateWrapper(e, `e => e.style.border = 'solid red 10px'`, "")
    // logger.info("Text: ", await e.evaluate(`e => e.textContent`))
    // logger.info("Class: ", await e.evaluate(`e => e.classList`))
    //e.evaluate(`(e) => e.style.border = 'solid red 10px'`);
}

// const isElementExistsByXpath = async (xpath: string, page: Page) => {
//    const elements = await page.$x(xpath);
//      if (elements.length === 0) return false;
//    else return true;
// }

const isElementExistsByXpath = async (xpath: string, page: Page): Promise<boolean> => {
    try {
      const element = await page.waitForSelector(`xpath/${xpath}`, { timeout: 1000 });
      return element !== null; // Return true if the element is found
    } catch (error) {
      // Handle timeout or other errors gracefully
      const err = error as Error;
      if (err.message.includes('Waiting failed')) {
        return false;
      }
      throw error; // Re-throw other errors
    }
  };

// const getElementByXpath = async (xpath: string, page: Page | ElementHandle<Element>) => {
//     const elements = await page.$x(xpath);
//     if (elements?.length === 0) throw new Error("No Element Found!: " + xpath);
//     else if (elements.length === 1) return elements[0]
//     else if (elements.length > 1) throw new Error("Many Elements Found!: " + xpath);
//     else throw new Error("Unknown Error!");
// }

const getElementByXpath = async (
    xpath: string,
    page: Page | ElementHandle<Element>
  ): Promise<ElementHandle<Element>> => {
    // Use $$ for all elements matching the XPath
    const elements = await page.$$(`xpath/${xpath}`);
  
    if (elements.length === 0) {
      throw new Error("No Element Found!: " + xpath);
    } else if (elements.length === 1) {
      return elements[0];
    } else if (elements.length > 1) {
      throw new Error("Many Elements Found!: " + xpath);
    } else {
      throw new Error("Unknown Error!");
    }
  };

// const getElementsByXpath = async (xpath: string, page: Page | ElementHandle<Element>) => {
//    const logger = GAB_Logger.getInstance();
//     const elements = await page.$x(xpath);
//     if (elements.length === 0) throw new Error("No Elements Found! " + xpath)
//     else {
//         logger.info("Elements length: " + elements.length)
//         // for (const elem of elements) {
//         //     logger.info(await elem.evaluate(el => el.textContent))
//         // }
//         return elements
//     }
// }

const getElementsByXpath = async (
    xpath: string,
    page: Page | ElementHandle<Element>
  ): Promise<ElementHandle<Element>[]> => {
    const logger = GAB_Logger.getInstance();
  
    // Fetch elements using the updated method
    const elements = await page.$$(`xpath/${xpath}`);
  
    if (elements.length === 0) {
      throw new Error("No Elements Found! " + xpath);
    } else {
      logger.info("Elements length: " + elements.length);
  
      // Optional: Uncomment to log element text content
      // for (const elem of elements) {
      //   logger.info(await elem.evaluate(el => el.textContent));
      // }
  
      return elements;
    }
  };

function randomNum(min: unknown, max: unknown) {
    const minimumLimit = Number.parseInt(min as string);
    const maximumLimit = Number.parseInt(max as string)
    //logger.info({min,max, minimumLimit, maximumLimit})
    return Math.floor(Math.random() * (maximumLimit - minimumLimit)) + minimumLimit; // You can remove the Math.floor if you don't want it to be an integer
}

async function autoScroll(page: Page, val: number) {
    const logger = GAB_Logger.getInstance();
    logger.info("Scrolling...")
    await evaluateWrapper(page, `async (val) => {
        await new Promise((resolve) => {
            let totalHeight = 0;
            const distance = 100;
            const timer = setInterval(() => {
                const scrollHeight = document.body.scrollHeight;
                window.scrollBy(0, distance);
                totalHeight += distance;

                if (totalHeight >= scrollHeight) {
                    clearInterval(timer);
                    resolve("");
                }
            }, val);
        });
    }`, val)
    // await page.evaluate(async (val) => {
    //     await new Promise((resolve) => {
    //         let totalHeight = 0;
    //         const distance = 100;
    //         const timer = setInterval(() => {
    //             const scrollHeight = document.body.scrollHeight;
    //             window.scrollBy(0, distance);
    //             totalHeight += distance;

    //             if (totalHeight >= scrollHeight) {
    //                 clearInterval(timer);
    //                 resolve("");
    //             }
    //         }, val);
    //     });
  // }, val);
}

async function manualScroll(page: Page, jump: number) {
    const logger = GAB_Logger.getInstance();
    logger.info("Scrolling...")
    await evaluateWrapper(page, `async (jump) => {
        await new Promise((resolve) => {
            window.scrollBy(0, jump);
            resolve("");
        });
    }`, jump)
    // await page.evaluate(async (jump) => {
    //     await new Promise((resolve) => {
    //         window.scrollBy(0, jump);
    //         resolve("");
    //     });
    // }, jump);
}

const disableImagesOnPage = async (page: Page) => {
    await page.setRequestInterception(true);
    page.on('request', request => {
        if (request.resourceType() === 'image')
            request.abort();
        else
            request.continue();
    });
}

//@ts-ignore
const centerAndBorder = async (elem: ElementHandle, { style, color, width }: ICenterAndBorderOptions) => {
    await evaluateWrapper(elem, `(e) => e.scrollIntoView({ behavior: "smooth", block: "center" })`, "")
    if (process.env.GAB_DEBUG_STYLES !== "1") return;
    await evaluateWrapper(elem, `(e, {style, color, width}) => {
        e.style.transition = "all 0.5s ease-in-out";
        e.style.setProperty("border", "${style} ${color} ${width}px", "important");
        e.style.borderRadius = "0px 20px 20px 20px";
        e.style.marginBottom = "18px";
        e.style.padding = "10px";
    }`, {style, color, width})
}

// const centerAndBorder = async (e: ElementHandle, { style, color, width }: ICenterAndBorderOptions) => {
//     await e.evaluate(e => e.scrollIntoView({ behavior: "smooth", block: "center" }));
//     e.evaluate((e: any, style, color, width) => {
//         e.style.transition = "all 0.5s ease-in-out";
//         // e.style.border = `${style} ${color} ${width}px`;
//         e.style.setProperty("border", `${style} ${color} ${width}px`, "important")
//         e.style.borderRadius = `0px 20px 20px 20px`;
//         e.style.marginBottom = `18px`;
//         e.style.padding = `10px`;
//     }, style, color, width);
// }


const evaluateWrapper = async (
    // @ts-ignore
    elementOrPage: ElementHandle | Page, 
    functionString: string, arg: any
) => {
    return await eval(`elementOrPage.evaluate(${functionString}, ${JSON.stringify(arg)})`)
}

const createWaitingPopup = async (page: Page) => {
    await page.evaluate(() => {
        const waitingPopup = document.createElement("div");
        waitingPopup.id = "waitingPopup";
        waitingPopup.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        width: fit-content;
        height: 19px;
        background-color: rgba(0, 0, 0, 0.5);
        z-index: 99999;
        color: #fff;
        font-weight: bold;
        padding: 10px;
        border-radius: 5px;
        white-space: nowrap;
        font-size: 15px;
        text-align: center;
        transform: translateX(-50%);
        box-shadow: rgb(100 100 111 / 20%) 0px 7px 29px 0px
        `;
        waitingPopup.innerHTML = "Waiting For: <span style='color:red;' id='bot_seconds'>0</span> Seconds";
        document.body?.appendChild(waitingPopup);
    })
}

const center = async (e: ElementHandle) => {
    await evaluateWrapper(e, `(e) => e.scrollIntoView({ behavior: "smooth", block: "center" })`, "")
    //await e.evaluate((e) => e.scrollIntoView({ behavior: "smooth", block: "center" }));
}


async function installMouseHelper(
    //@ts-ignore
    page: Page
) {
    try {
        const functionn = `() => {
            // Install mouse helper only for top-level frame.
            if (window !== window.parent)
                return;
                
            window.addEventListener('DOMContentLoaded', () => {
                const box = document.createElement('div');
                box.setAttribute('data-gab-cursor', '');
                const styleElement = document.createElement('style');
                styleElement.innerHTML = \`
                    [data-gab-cursor] {
                        pointer-events: none;
                        position: absolute;
                        top: 0;
                        z-index: 10000;
                        left: 0;
                        width: 20px;
                        height: 20px;
                        background: yellow;
                        border: 1px solid white;
                        border-radius: 10px;
                        margin: -10px 0 0 -10px;
                        padding: 0;
                        transition: background .2s, border-radius .2s, border-color .2s;
                    }
                    [data-gab-cursor].button-1 {
                        transition: none;
                        background: green;
                    }
                    [data-gab-cursor].button-2 {
                        transition: none;
                        border-color: rgba(0,0,255,0.9);
                    }
                    [data-gab-cursor].button-3 {
                        transition: none;
                        border-radius: 4px;
                    }
                    [data-gab-cursor].button-4 {
                        transition: none;
                        border-color: rgba(255,0,0,0.9);
                    }
                    [data-gab-cursor].button-5 {
                        transition: none;
                        border-color: rgba(0,255,0,0.9);
                    }
                \`;
                document.head.appendChild(styleElement);
                document.body.appendChild(box);
                document.addEventListener('mousemove', event => {
                    box.style.left = event.pageX + 'px';
                    box.style.top = event.pageY + 'px';
                    updateButtons(event.buttons);
                }, true);
                document.addEventListener('mousedown', event => {
                    updateButtons(event.buttons);
                    box.classList.add('button-' + event.which);
                }, true);
                document.addEventListener('mouseup', event => {
                    updateButtons(event.buttons);
                    box.classList.remove('button-' + event.which);
                }, true);
                function updateButtons(buttons) {
                    for (let i = 0; i < 5; i++)
                        box.classList.toggle('button-' + i, (buttons & (1 << i)));
                }
            }, false);
        }`;
        await eval(`page.evaluateOnNewDocument(${functionn})`)
        //await page.evaluateOnNewDocument(functionn);
    }
    catch (error) {
        console.error("Error For Mouse Marker: ", error)
    }
}

const moveMouse = async (elem: ElementHandle<Element>, page: Page) => {
    const logger = GAB_Logger.getInstance();
    const cordinates = await elem.boundingBox();
    if (cordinates) {
        const { x, y, width, height } = cordinates;
        logger.info("Moving Mouse...")
        await humanMouseMove(page, x + width / 2, y + height / 2);
        logger.info("Mouse Moved.")
    } else logger.info("Mouse Not Moving Because Element Is Not Properly Visible.");
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const mousePositions = new WeakMap<Page, { x: number; y: number }>();

const jitter = (range: number) => (Math.random() * 2 - 1) * range;

const humanMouseMove = async (page: Page, targetX: number, targetY: number) => {
    const from = mousePositions.get(page) || {
        x: 120 + Math.random() * 300,
        y: 120 + Math.random() * 200,
    };
    const cp1x = from.x + (targetX - from.x) * 0.25 + jitter(70);
    const cp1y = from.y + (targetY - from.y) * 0.25 + jitter(70);
    const cp2x = from.x + (targetX - from.x) * 0.75 + jitter(70);
    const cp2y = from.y + (targetY - from.y) * 0.75 + jitter(70);
    const steps = 28 + Math.floor(Math.random() * 28);
    for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const x = (1 - ease) ** 3 * from.x + 3 * (1 - ease) ** 2 * ease * cp1x + 3 * (1 - ease) * ease ** 2 * cp2x + ease ** 3 * targetX;
        const y = (1 - ease) ** 3 * from.y + 3 * (1 - ease) ** 2 * ease * cp1y + 3 * (1 - ease) * ease ** 2 * cp2y + ease ** 3 * targetY;
        await page.mouse.move(x, y, { steps: 1 });
        if (Math.random() < 0.08) await sleep(4 + Math.random() * 20);
    }
    // small settle movement
    await page.mouse.move(targetX + jitter(1.5), targetY + jitter(1.5), { steps: 1 });
    mousePositions.set(page, { x: targetX, y: targetY });
};

const humanClick = async (page: Page, elem: ElementHandle<Element>) => {
    try {
        await elem.evaluate((e: any) => e.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    } catch { /* ignore */ }
    await sleep(250 + Math.random() * 400);
    const box = await elem.boundingBox();
    if (!box) {
        await elem.click();
        return;
    }
    const rx = 0.22 + Math.random() * 0.56;
    const ry = 0.22 + Math.random() * 0.56;
    const tx = box.x + box.width * rx;
    const ty = box.y + box.height * ry;
    await humanMouseMove(page, tx, ty);
    await sleep(120 + Math.random() * 350);
    await page.mouse.down();
    await sleep(45 + Math.random() * 65);
    await page.mouse.up();
    await sleep(80 + Math.random() * 200);
};

const humanType = async (page: Page, text: string) => {
    for (const ch of text) {
        await page.keyboard.type(ch, { delay: 0 });
        let d = 95 + Math.random() * 190;
        if (ch === ' ') d += 60 + Math.random() * 180;
        if (Math.random() < 0.06) d += 350 + Math.random() * 650;
        await sleep(d);
    }
};

const humanScroll = async (page: Page, amount: number, maxStep = 260) => {
    let remaining = amount;
    const direction = amount >= 0 ? 1 : -1;
    let wheelSupported = true;
    while (Math.abs(remaining) > 1) {
        const step = Math.min(Math.abs(remaining), 70 + Math.floor(Math.random() * Math.max(1, maxStep - 70)));
        if (wheelSupported) {
            try {
                const result = await Promise.race([
                    page.mouse.wheel({ deltaY: direction * step }).then(() => 'ok').catch(() => 'err'),
                    sleep(2500).then(() => 'timeout'),
                ]);
                if (result !== 'ok') wheelSupported = false;
            } catch {
                wheelSupported = false;
            }
        }
        if (!wheelSupported) {
            try {
                await page.evaluate((dy: number) => window.scrollBy(0, dy), direction * step);
            } catch {
                break;
            }
        }
        remaining -= direction * step;
        await sleep(280 + Math.random() * 450);
        if (Math.random() < 0.25) await sleep(400 + Math.random() * 900);
    }
};

function waitAndThrowErrorIfTimedOut(seconds: number, message: string) {
    return new Promise((_, reject) => {
        setTimeout(() => reject(new Error(`${message}. Waited for ${seconds} seconds.`)), seconds * 1000);
    });
}

export { evaluateWrapper, moveMouse, humanMouseMove, humanClick, humanType, humanScroll, sleep, installMouseHelper, getElementByXpath, isElementExistsByXpath, randomNum, getElementsByXpath, autoScroll, disableImagesOnPage, debugElement, centerAndBorder, center, createWaitingPopup, waitAndThrowErrorIfTimedOut, manualScroll }