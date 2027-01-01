import { spawn, ChildProcess } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { app } from 'electron';

let activeChild: ChildProcess | null = null;
let stopRequested = false;

export const resetCamoufoxRunnerStop = () => {
    stopRequested = false;
};

export const stopCamoufoxRunner = async (): Promise<boolean> => {
    stopRequested = true;
    const child = activeChild;
    if (!child || !child.pid) return false;
    try {
        await new Promise<void>((resolve) => {
            const killer = spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true });
            const done = () => resolve();
            killer.on('close', done);
            killer.on('error', done);
            setTimeout(done, 3000);
        });
    } catch { /* ignore */ }
    try { if (!child.killed) child.kill(); } catch { /* ignore */ }
    return true;
};

export interface CamoufoxProxyConfig {
    type?: string;
    host: string;
    port: number;
    username?: string;
    password?: string;
}

export interface CamoufoxRoundConfig {
    proxy?: CamoufoxProxyConfig | null;
    searchEngine: string;
    keyword: string;
    websites: string[];
    targetAllWebsites: boolean;
    locale: string;
    browserScanCheck: boolean;
    solveCaptchaWithWhisper: boolean;
    serpScrolling?: boolean;
    markAd?: boolean;
    minDelay?: number;
    maxDelay?: number;
    videoDir?: string;
    videoFileName?: string;
}

export interface CamoufoxRoundResult {
    status: 'clicked' | 'no_ads' | 'no_target_ad' | 'blocked' | 'signin_wall' | 'error';
    website: string;
    landingUrl: string;
    hasGclid: boolean;
    aclkRequests: number;
    conversionRequests: number;
    totalTracked: number;
    visibleAds: string[];
    browserScanVerdict: string;
    captchaSolved: boolean;
    userAgent: string;
    screenResolution: string;
    timezone: string;
    locale: string;
    error: string;
    videoPath?: string;
    videoPaths?: string[];
}

function resolveResourcePath(relative: string): string {
    if (app.isPackaged) {
        return path.join(path.dirname(app.getPath('exe')), 'resources', 'app.asar.unpacked', 'resources', relative);
    }
    return path.join(__dirname, '../../', 'resources', relative);
}

function resolvePythonExecutable(): string {
    const bundledWindowless = resolveResourcePath(path.join('runtime', 'python', 'pythonw.exe'));
    if (fs.existsSync(bundledWindowless)) return bundledWindowless;
    const bundled = resolveResourcePath(path.join('runtime', 'python', 'python.exe'));
    if (fs.existsSync(bundled)) return bundled;
    return process.env.GAB_PYTHON || 'python';
}

export const runCamoufoxRound = (
    config: CamoufoxRoundConfig,
    onLog: (message: string) => void,
    timeoutMs = 240000
): Promise<CamoufoxRoundResult> => {
    return new Promise((resolve) => {
        const configPath = path.join(os.tmpdir(), `gab_camoufox_${uuidv4()}.json`);
        let settled = false;
        let result: CamoufoxRoundResult | null = null;
        const finish = (value: CamoufoxRoundResult) => {
            if (settled) return;
            settled = true;
            if (config.videoDir) {
                try {
                    const files = fs.readdirSync(config.videoDir)
                        .filter(f => f.toLowerCase().endsWith('.webm'))
                        .map(f => ({ path: path.join(config.videoDir as string, f), name: f }))
                        .sort((a, b) => {
                            const sa = fs.statSync(a.path);
                            const sb = fs.statSync(b.path);
                            return (sa.birthtimeMs - sb.birthtimeMs) || (sa.mtimeMs - sb.mtimeMs);
                        });
                    if (files.length > 0) {
                        const baseName = config.videoFileName || 'video.webm';
                        const stem = baseName.replace(/\.webm$/i, '');
                        const saved: string[] = [];
                        files.forEach((file, index) => {
                            const targetName = files.length === 1 ? baseName : `${stem}-${index + 1}.webm`;
                            const dst = path.join(config.videoDir as string, targetName);
                            if (file.path !== dst) fs.renameSync(file.path, dst);
                            saved.push(dst);
                        });
                        value.videoPath = saved[0];
                        value.videoPaths = saved;
                    }
                } catch (error) {
                    onLog(`Failed to finalize Camoufox video: ${(error as Error).message}`);
                }
            }
            try { fs.unlinkSync(configPath); } catch { /* ignore */ }
            resolve(value);
        };
        try {
            fs.writeFileSync(configPath, JSON.stringify(config), 'utf8');
        } catch (error) {
            finish({
                status: 'error', website: 'N/A', landingUrl: '', hasGclid: false,
                aclkRequests: 0, conversionRequests: 0, totalTracked: 0, visibleAds: [],
                browserScanVerdict: '', captchaSolved: false, userAgent: '', screenResolution: 'N/A',
                timezone: '', locale: config.locale, error: `Failed to write runner config: ${(error as Error).message}`,
            });
            return;
        }

        const stoppedResult = (): CamoufoxRoundResult => ({
            status: 'error', website: 'N/A', landingUrl: '', hasGclid: false,
            aclkRequests: 0, conversionRequests: 0, totalTracked: 0, visibleAds: [],
            browserScanVerdict: '', captchaSolved: false, userAgent: '', screenResolution: 'N/A',
            timezone: '', locale: config.locale, error: 'Stopped by user',
        });
        if (stopRequested) {
            finish(stoppedResult());
            return;
        }
        const python = resolvePythonExecutable();
        const script = resolveResourcePath('camoufox_runner.py');
        const spawnEnv: NodeJS.ProcessEnv = { ...process.env, PYTHONIOENCODING: 'utf-8' };
        const bundledPlaywrightBrowsers = resolveResourcePath(path.join('runtime', 'ms-playwright'));
        if (fs.existsSync(bundledPlaywrightBrowsers)) {
            spawnEnv.PLAYWRIGHT_BROWSERS_PATH = bundledPlaywrightBrowsers;
        }
        if (stopRequested) {
            finish(stoppedResult());
            return;
        }
        const child = spawn(python, [script, configPath], {
            env: spawnEnv,
            windowsHide: false,
        });
        activeChild = child;

        let stdoutBuffer = '';
        const handleLine = (line: string) => {
            const trimmed = line.trim();
            if (!trimmed) return;
            if (trimmed.startsWith('GAB_LOG:')) {
                onLog(trimmed.slice('GAB_LOG:'.length));
            } else if (trimmed.startsWith('GAB_RESULT:')) {
                try {
                    result = JSON.parse(trimmed.slice('GAB_RESULT:'.length)) as CamoufoxRoundResult;
                } catch (error) {
                    onLog(`Failed to parse Camoufox result: ${(error as Error).message}`);
                }
            } else {
                onLog(trimmed);
            }
        };

        child.stdout.on('data', (chunk: Buffer) => {
            stdoutBuffer += chunk.toString('utf8');
            let idx: number;
            while ((idx = stdoutBuffer.indexOf('\n')) >= 0) {
                const line = stdoutBuffer.slice(0, idx);
                stdoutBuffer = stdoutBuffer.slice(idx + 1);
                handleLine(line);
            }
        });
        child.stderr.on('data', (chunk: Buffer) => {
            const text = chunk.toString('utf8').trim();
            if (text) onLog(`[camoufox stderr] ${text.slice(0, 400)}`);
        });

        const timer = setTimeout(() => {
            onLog('Camoufox runner timed out; killing process.');
            try { child.kill(); } catch { /* ignore */ }
        }, timeoutMs);

        child.on('error', (error) => {
            clearTimeout(timer);
            if (activeChild === child) activeChild = null;
            finish({
                status: 'error', website: 'N/A', landingUrl: '', hasGclid: false,
                aclkRequests: 0, conversionRequests: 0, totalTracked: 0, visibleAds: [],
                browserScanVerdict: '', captchaSolved: false, userAgent: '', screenResolution: 'N/A',
                timezone: '', locale: config.locale, error: `Failed to start Camoufox runner: ${error.message}`,
            });
        });

        child.on('close', () => {
            clearTimeout(timer);
            if (activeChild === child) activeChild = null;
            if (stdoutBuffer.trim()) handleLine(stdoutBuffer);
            if (result) {
                finish(result);
            } else if (stopRequested) {
                finish(stoppedResult());
            } else {
                finish({
                    status: 'error', website: 'N/A', landingUrl: '', hasGclid: false,
                    aclkRequests: 0, conversionRequests: 0, totalTracked: 0, visibleAds: [],
                    browserScanVerdict: '', captchaSolved: false, userAgent: '', screenResolution: 'N/A',
                    timezone: '', locale: config.locale, error: 'Camoufox runner produced no result',
                });
            }
        });
    });
};
