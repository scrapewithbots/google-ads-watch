import { Page } from 'puppeteer';
import { execFileSync } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { GAB_Logger } from '../logger/logs';

const whisperCode = "from faster_whisper import WhisperModel\nimport sys\nm=WhisperModel('small.en', device='cpu', compute_type='int8')\nsegs,info=m.transcribe(sys.argv[1], beam_size=5, condition_on_previous_text=False)\nprint('TEXT:', ''.join(s.text for s in segs).strip())";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const transcribe = (file: string): string => {
    const python = process.env.GAB_PYTHON || 'python';
    const out = execFileSync(python, ['-c', whisperCode, file], { encoding: 'utf8', timeout: 120000 });
    const match = out.match(/TEXT:\s*(.+)/);
    return match ? match[1].trim() : '';
};

export const solveGoogleCaptcha = async (page: Page, maxAttempts = 3): Promise<boolean> => {
    const logger = GAB_Logger.getInstance();
    try {
        logger.info("Whisper captcha solver: starting...");
        await sleep(1200);
        // Wait for the recaptcha anchor frame and the checkbox element to finish rendering
        let anchorFrame: any = null;
        let checkbox: any = null;
        for (let i = 0; i < 40 && !checkbox; i++) {
            anchorFrame = page.frames().find((f) => /recaptcha\/(enterprise|api2)\/anchor/.test(f.url()));
            if (anchorFrame) {
                checkbox = await anchorFrame.$('#recaptcha-anchor').catch(() => null);
            }
            if (!checkbox) await sleep(500);
        }
        if (!anchorFrame) {
            logger.warn("Whisper captcha solver: no recaptcha anchor frame found.");
            return false;
        }
        if (!checkbox) {
            logger.warn("Whisper captcha solver: checkbox not found.");
            return false;
        }
        await checkbox.click().catch(() => { /* ignore */ });
        await sleep(2500);

        let bframe: any = null;
        for (let i = 0; i < 20; i++) {
            bframe = page.frames().find((f) => /recaptcha\/(enterprise|api2)\/bframe/.test(f.url()));
            if (bframe) {
                const ready = await bframe.evaluate(() => !!(document.getElementById('audio-source') || document.getElementById('recaptcha-audio-button') || document.getElementById('rc-imageselect'))).catch(() => false);
                if (ready) break;
            }
            await sleep(500);
        }
        if (!bframe) {
            logger.warn("Whisper captcha solver: no bframe after checkbox.");
            return false;
        }

        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
            if (!page.url().includes('/sorry')) {
                logger.info("Whisper captcha solver: page left /sorry (solved).");
                return true;
            }
            let hasAudio = await bframe.evaluate(() => !!document.getElementById('audio-source')).catch(() => false);
            if (!hasAudio) {
                const audioBtn = await bframe.$('#recaptcha-audio-button').catch(() => null);
                if (audioBtn) {
                    await audioBtn.click().catch(() => { /* ignore */ });
                    await sleep(1200);
                    bframe = page.frames().find((f) => /recaptcha\/(enterprise|api2)\/bframe/.test(f.url()));
                    if (!bframe) break;
                    for (let i = 0; i < 16; i++) {
                        const ready = await bframe.evaluate(() => !!document.getElementById('audio-source')).catch(() => false);
                        if (ready) break;
                        await sleep(500);
                    }
                } else {
                    const frameText = await bframe.evaluate(() => (document.body ? document.body.innerText.replace(/\s+/g, ' ').slice(0, 160) : '')).catch(() => '');
                    logger.warn(`Whisper captcha solver: no audio button; challenge text: ${frameText}`);
                }
            }
            const audioData = await bframe.evaluate(async () => {
                const audio = document.getElementById('audio-source') as HTMLAudioElement | null;
                const url = audio ? audio.src : null;
                if (!url) return null;
                const res = await fetch(url);
                const buf = await res.arrayBuffer();
                const bytes = new Uint8Array(buf);
                let bin = '';
                for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
                return btoa(bin);
            }).catch(() => null);
            if (!audioData) {
                const frameText = await bframe.evaluate(() => (document.body ? document.body.innerText.replace(/\s+/g, ' ').slice(0, 160) : '')).catch(() => '');
                logger.warn(`Whisper captcha solver: attempt ${attempt} no audio data; challenge text: ${frameText}`);
                await sleep(1500);
                continue;
            }
            const tmpFile = path.join(os.tmpdir(), `gab_captcha_${uuidv4()}.mp3`);
            fs.writeFileSync(tmpFile, Buffer.from(audioData, 'base64'));
            let answer = '';
            try {
                answer = transcribe(tmpFile);
            } catch (error) {
                logger.warn(`Whisper captcha solver: whisper failed: ${(error as Error).message}`);
            } finally {
                try { fs.unlinkSync(tmpFile); } catch { /* ignore */ }
            }
            if (!answer) {
                logger.warn(`Whisper captcha solver: attempt ${attempt} empty transcript.`);
                continue;
            }
            logger.info(`Whisper captcha solver: attempt ${attempt} transcript: "${answer}"`);
            await bframe.evaluate((ans: string) => {
                const el = document.getElementById('audio-response') as HTMLInputElement | null;
                if (el) {
                    el.focus();
                    el.value = ans;
                    el.dispatchEvent(new Event('input', { bubbles: true }));
                    el.dispatchEvent(new Event('change', { bubbles: true }));
                }
                const btn = document.getElementById('recaptcha-verify-button') as HTMLButtonElement | null;
                if (btn) btn.click();
            }, answer).catch(() => { /* ignore */ });

            for (let i = 0; i < 20; i++) {
                await sleep(500);
                if (!page.url().includes('/sorry')) {
                    logger.info("Whisper captcha solver: solved, search page loaded.");
                    return true;
                }
            }
            bframe = page.frames().find((f) => /recaptcha\/(enterprise|api2)\/bframe/.test(f.url()));
            if (!bframe) {
                if (!page.url().includes('/sorry')) return true;
                break;
            }
            logger.info(`Whisper captcha solver: attempt ${attempt} did not solve, retrying...`);
            await sleep(800);
        }
        logger.warn("Whisper captcha solver: giving up after attempts.");
        return false;
    } catch (error) {
        logger.warn(`Whisper captcha solver error: ${(error as Error).message}`);
        return false;
    }
};
