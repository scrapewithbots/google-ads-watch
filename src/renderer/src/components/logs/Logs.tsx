import { useState, useEffect, useRef } from 'react';
import { Hook, Console, Unhook } from 'console-feed';
import { Message } from 'console-feed/lib/definitions/Console';

import './Logs.scss';
import BrandMark from '../brand/BrandMark';
import { useBot } from '../Contexts/BotContext';
import { useUi } from '../Contexts/UiContext';

const LogsScreen = () => {
    const logContainerRef = useRef<Console>(null);
    const [isBottom, setIsBottom] = useState(true);
    const [maxLogs, setMaxLogs] = useState(30);
    const { waitingTime, condition, appVersion, diskSpace, statData } = useBot();
    const { sendUIDataToServer } = useUi();

    const [logs, setLogs] = useState<Array<Message>>([{
        method: 'log',
        data: [`Version ${appVersion}, logs Module Loaded. Happy Clicking!`],
    }]);

    const pad = (num: number, width: number) => String(num).padStart(width, '0');

    const getTimestamp = () => {
        const date = new Date();
        return `[${pad(date.getHours(), 2)}:${pad(date.getMinutes(), 2)}:${pad(date.getSeconds(), 2)}]`;
    };

    const convertHMS = (value: string) => {
        const sec = parseInt(value, 10) || 0;
        let hours: any = Math.floor(sec / 3600);
        let minutes: any = Math.floor((sec - (hours * 3600)) / 60);
        let seconds: any = sec - (hours * 3600) - (minutes * 60);
        if (hours < 10) hours = '0' + hours;
        if (minutes < 10) minutes = '0' + minutes;
        if (seconds < 10) seconds = '0' + seconds;
        return `${hours}:${minutes}:${seconds}`;
    };

    useEffect(() => {
        const logsBox = document.querySelector("[data-method='log'");

        Hook(
            window.console,
            (log) => {
                log.timestamp = getTimestamp();
                setLogs((currLogs) => {
                    if (currLogs.length >= maxLogs) {
                        return [...currLogs.slice(1), log];
                    }
                    return [...currLogs, log];
                });
                if (logsBox) {
                    if (logsBox.parentElement) {
                        const { parentElement } = logsBox;
                        if (isBottom === true) {
                            parentElement.scrollTop = parentElement.scrollHeight;
                        }
                    }
                }
            },
            false
        );
        return () => {
            Unhook(window.console as any);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isBottom, maxLogs]);

    useEffect(() => {
        const logsBox = document.querySelector("[data-method='log'");
        if (logsBox) {
            if (logsBox.parentElement) {
                const { parentElement } = logsBox;
                parentElement.classList.add('logs-box');
                parentElement.onscroll = () => {
                    if (parentElement.scrollTop + parentElement.offsetHeight >= parentElement.scrollHeight - 4) {
                        setIsBottom(true);
                    } else {
                        setIsBottom(false);
                    }
                };
            }
        }
    }, []);

    useEffect(() => {
        if (maxLogs > 500) setMaxLogs(500);
        if (maxLogs < 10) setMaxLogs(10);
    }, [maxLogs]);

    const bytesToMB = (bytes: number) => (bytes / 1024 / 1024).toFixed(2);

    const closeWindow = () => sendUIDataToServer({ window: 'LOG_WINDOW', action: 'CLOSE' });
    const minimizeWindow = () => sendUIDataToServer({ window: 'LOG_WINDOW', action: 'MINIMIZE' });
    const maximizeWindow = () => sendUIDataToServer({ window: 'LOG_WINDOW', action: 'MAXIMIZE' });

    return (
        <div className="logs-module">
            <header className="logs-topbar">
                <div className="logs-brand">
                    <span className="logs-brand-mark"><BrandMark size={20} /></span>
                    <span className="logs-brand-name">scrapewithbots</span>
                    <span className="logs-brand-divider" />
                    <span className="logs-brand-product">Activity</span>
                </div>

                <div className="logs-pills">
                    <span className={`logs-pill ${condition.toLowerCase()}`}>
                        <span className={`status-dot${condition === 'RUNNING' ? ' running' : ''}`} />
                        {condition}
                    </span>
                    <span className="logs-pill">Waiting <strong>{waitingTime}</strong></span>
                    <span className="logs-pill">Campaign <strong>{statData.campaignId}</strong></span>
                </div>

                <div className="logs-window-actions">
                    <button type="button" className="titlebar-btn" onClick={minimizeWindow} aria-label="Minimize">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2.5 7h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                    </button>
                    <button type="button" className="titlebar-btn" onClick={maximizeWindow} aria-label="Maximize">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="2.5" y="2.5" width="9" height="9" rx="1.6" stroke="currentColor" strokeWidth="1.4" /></svg>
                    </button>
                    <button type="button" className="titlebar-btn titlebar-btn-danger" onClick={closeWindow} aria-label="Close">
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
                    </button>
                </div>
            </header>

            <div className="logs-body">
                <div className="logs-terminal">
                    <div className="logs-terminal-head">
                        <span>{isBottom ? 'Live logs' : 'Logs paused — scroll to bottom to resume'}</span>
                        <span className="logs-terminal-dot" />
                    </div>
                    <div className="logs-console-wrap">
                        <Console
                            logs={logs as any}
                            variant="dark"
                            styles={{ overflowY: 'auto', height: '100%', background: '#0b1220', fontSize: '12px' }}
                            ref={logContainerRef}
                        />
                    </div>
                </div>
            </div>

            <footer className="logs-footer">
                <div className="logs-stat">
                    <label>App Version</label>
                    <span>{appVersion || 'N/A'}</span>
                </div>
                <div className="logs-stat">
                    <label>Disk Space Left</label>
                    <span>{diskSpace.diskPath} {diskSpace.free ? bytesToMB(diskSpace.free) + ' MB' : 'Calculating...'}</span>
                </div>
                <div className="logs-stat">
                    <label>Running Time</label>
                    <span>{convertHMS(statData.botRunningTimeInSeconds)}</span>
                </div>
                <div className="logs-stat">
                    <label>Rounds Processed</label>
                    <span>{statData.roundNo === 'N/A' ? 'Not Active' : `${statData.roundNo}/${statData.totalRounds}`}</span>
                </div>
                <div className="logs-stat logs-max">
                    <label>Max Logs</label>
                    <input type="number" value={maxLogs} max={500} min={10} onChange={(e) => setMaxLogs(parseInt(e.target.value) || 10)} />
                </div>
                <button
                    type="button"
                    className="logs-clear-btn"
                    onClick={() => setLogs([{ method: 'warn', data: ['Logs Cleared'] }])}
                    disabled={logs.length === 1}
                >
                    Clear logs
                </button>
            </footer>
        </div>
    );
};

export default LogsScreen;
