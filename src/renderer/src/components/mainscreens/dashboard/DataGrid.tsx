import React, { useMemo, useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

import './DataGrid.scss';
import { useSettings } from '../../Contexts/SettingsContext';
import { useBot } from '../../Contexts/BotContext';

const PlayIcon = () => (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <path d="M3.2 2.3v9.4c0 .5.55.8.98.53l7.2-4.7a.63.63 0 0 0 0-1.06l-7.2-4.7a.63.63 0 0 0-.98.53Z" fill="currentColor" />
    </svg>
);

const StopIcon = () => (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
        <rect x="2.6" y="2.6" width="8.8" height="8.8" rx="2" fill="currentColor" />
    </svg>
);

const CalendarIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <rect x="3.5" y="5" width="17" height="15.5" rx="3" stroke="currentColor" strokeWidth="1.7" />
        <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
);

const DownloadIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19.5h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const VideoIcon = () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="5.5" width="13" height="13" rx="3" stroke="currentColor" strokeWidth="1.7" />
        <path d="m16 10 5-2.7v9.4L16 14" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
);

const CloseIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
        <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
);

function convertHMS(value: string) {
    const sec = parseInt(value, 10) || 0;
    let hours: any = Math.floor(sec / 3600);
    let minutes: any = Math.floor((sec - (hours * 3600)) / 60);
    let seconds: any = sec - (hours * 3600) - (minutes * 60);
    if (hours < 10) hours = '0' + hours;
    if (minutes < 10) minutes = '0' + minutes;
    if (seconds < 10) seconds = '0' + seconds;
    return hours + ':' + minutes + ':' + seconds;
}

const formatDate = (value: any) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const requestRecordings = (payload: any) => new Promise<any>((resolve, reject) => {
    const localApi = window.localApi;
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const timer = setTimeout(() => {
        localApi.off('RECORDINGS', handler);
        reject(new Error('Recording lookup timed out.'));
    }, 10000);
    const handler = (message: any) => {
        if (!message || message.requestId !== requestId) return;
        clearTimeout(timer);
        localApi.off('RECORDINGS', handler);
        resolve(message);
    };
    localApi.on('RECORDINGS', handler);
    localApi.send('RECORDINGS', { requestId, ...payload });
});

export default function DataGridAds() {
    const {
        desktopUARows, keywordRows, proxyRows, mobileUARows,
        screenResolutionRows, websiteRows, botSettings
    } = useSettings();
    const {
        condition, setConditon, sendBotDataToServer, setClickStatsRows,
        clickStatsRows, setScheduleTime, scheduleTime, scheduleTimeLeft
    } = useBot();

    const [error, setError] = useState('');
    const [scheduleOpen, setScheduleOpen] = useState(false);
    const [scheduleError, setScheduleError] = useState('');
    const [expandedRow, setExpandedRow] = useState<string | number | null>(null);
    const [videoModal, setVideoModal] = useState<{
        campaignId: string;
        roundNo: number;
        files: string[];
        index: number;
        loading: boolean;
        error?: string;
    } | null>(null);

    const validateBeforeLaunch = () => {
        if (desktopUARows.length < 1) throw new Error('Please add at least one desktop user agent.');
        if (keywordRows.length < 1) throw new Error('Please add at least one keyword.');
        if (proxyRows.length < 1) throw new Error('Please add at least one proxy.');
        if (mobileUARows.length < 1) throw new Error('Please add at least one mobile user agent.');
        if (screenResolutionRows.length < 1) throw new Error('Please add at least one screen resolution.');
        if (websiteRows.length < 1) throw new Error('Please add at least one website.');

        if (!desktopUARows.find(row => row.enabled)) throw new Error('Please enable at least one desktop user agent.');
        if (!keywordRows.find(row => row.enabled)) throw new Error('Please enable at least one keyword.');
        if (!proxyRows.find(row => row.enabled)) throw new Error('Please enable at least one proxy.');
        if (!mobileUARows.find(row => row.enabled)) throw new Error('Please enable at least one mobile user agent.');
        if (!screenResolutionRows.find(row => row.enabled)) throw new Error('Please enable at least one screen resolution.');
        if (!botSettings.targetAllWebsites && !websiteRows.find(row => row.enabled)) {
            throw new Error('Please enable at least one website or enable "target all websites".');
        }
    };

    const startBot = () => {
        try {
            validateBeforeLaunch();
            setError('');
            sendBotDataToServer('START');
        } catch (err) {
            setError((err as Error).message);
        }
    };

    const stopBot = () => {
        setError('');
        sendBotDataToServer('STOP');
    };

    const openSchedule = () => {
        setScheduleError('');
        setScheduleOpen(true);
    };

    const confirmSchedule = () => {
        try {
            validateBeforeLaunch();
            if (!scheduleTime) throw new Error('Please choose a date and time.');
            setScheduleTime(scheduleTime);
            setConditon('SCHEDULED');
            setScheduleOpen(false);
        } catch (err) {
            setScheduleError((err as Error).message);
        }
    };

    const cancelSchedule = () => {
        setScheduleTime(null);
        setConditon('IDLE');
    };

    const rows = useMemo(() => {
        return clickStatsRows
            .map((row, no) => ({
                ...row,
                _key: row.id ?? `${row.campaignId ?? 'row'}-${row.roundNo}-${no}`,
                _no: row.id ?? no + 1,
                _date: new Date(row.date as any),
            }))
            .sort((a, b) => {
                const ta = Number.isNaN(a._date.getTime()) ? 0 : a._date.getTime();
                const tb = Number.isNaN(b._date.getTime()) ? 0 : b._date.getTime();
                return tb - ta;
            });
    }, [clickStatsRows]);

    const exportCsv = () => {
        const header = ['campaignId', 'roundNo', 'website', 'keyword', 'clicked', 'proxy', 'userAgent', 'screenResolution', 'error', 'date'];
        const escape = (value: any) => `"${String(value ?? '').replace(/"/g, '""')}"`;
        const lines = [header.join(',')].concat(
            clickStatsRows.map((row: any) => header.map((key) => escape(row[key])).join(','))
        );
        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `click-stats-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    };

    const removeTemporary = () => setClickStatsRows([]);

    const removePermanent = () => {
        sendBotDataToServer('CLEAR_DB');
        setClickStatsRows([]);
    };

    const openVideo = async (row: any) => {
        if (!row.campaignId) {
            setVideoModal({ campaignId: '', roundNo: row.roundNo, files: [], index: 0, loading: false, error: 'No campaign ID is linked to this record.' });
            return;
        }
        setVideoModal({ campaignId: row.campaignId, roundNo: row.roundNo, files: [], index: 0, loading: true });
        try {
            const response = await requestRecordings({ action: 'LIST', campaignId: row.campaignId, roundNo: row.roundNo });
            const files: string[] = response?.files || [];
            setVideoModal({
                campaignId: row.campaignId,
                roundNo: row.roundNo,
                files,
                index: 0,
                loading: false,
                error: files.length ? undefined : 'No recording found for this round.',
            });
        } catch (err) {
            setVideoModal({
                campaignId: row.campaignId,
                roundNo: row.roundNo,
                files: [],
                index: 0,
                loading: false,
                error: (err as Error).message,
            });
        }
    };

    const videoSrc = (modal: NonNullable<typeof videoModal>) => {
        if (!modal.files[modal.index]) return '';
        const file = encodeURIComponent(modal.files[modal.index]);
        return `gab-video://local/${encodeURIComponent(modal.campaignId)}/round-${modal.roundNo}/${file}`;
    };

    const successCount = clickStatsRows.filter(r => r.clicked).length;
    const failCount = clickStatsRows.length - successCount;

    return (
        <div className="activity-card">
            <div className="activity-header">
                <div>
                    <h2>Click activity</h2>
                    <p>Latest rounds, tracked clicks and evidence recordings.</p>
                </div>
                <div className="activity-actions">
                    {condition === 'IDLE' && (
                        <button className="swb-btn swb-btn-ghost" onClick={openSchedule}>
                            <CalendarIcon /> Schedule
                        </button>
                    )}
                    {condition === 'SCHEDULED' && (
                        <button className="swb-btn swb-btn-ghost" onClick={cancelSchedule}>
                            <CalendarIcon /> Cancel ({convertHMS(String(scheduleTimeLeft))})
                        </button>
                    )}
                    {condition === 'IDLE' && (
                        <button className="swb-btn swb-btn-primary" onClick={startBot}>
                            <PlayIcon /> Start Bot
                        </button>
                    )}
                    {condition === 'STARTING' && (
                        <button className="swb-btn swb-btn-primary" disabled>
                            <span className="btn-spinner" /> Starting...
                        </button>
                    )}
                    {condition === 'RUNNING' && (
                        <button className="swb-btn swb-btn-stop" onClick={stopBot}>
                            <StopIcon /> Stop Bot
                        </button>
                    )}
                </div>
            </div>

            {error && <div className="activity-banner error">{error}</div>}

            <div className="activity-subbar">
                <div className="activity-counts">
                    <span className="activity-count">{rows.length} records</span>
                    <span className="activity-count success">{successCount} clicked</span>
                    <span className="activity-count danger">{failCount} failed</span>
                </div>
                <div className="activity-secondary-actions">
                    <button className="swb-link-btn" onClick={exportCsv} disabled={rows.length === 0}>
                        <DownloadIcon /> Export CSV
                    </button>
                    <button className="swb-link-btn" onClick={removeTemporary} disabled={rows.length === 0}>
                        Remove temporary
                    </button>
                    <button className="swb-link-btn danger" onClick={removePermanent} disabled={rows.length === 0}>
                        Clear database
                    </button>
                </div>
            </div>

            <div className="activity-table-wrap">
                {rows.length === 0 ? (
                    <div className="activity-empty">
                        <div className="activity-empty-icon"><BrandIcon /></div>
                        <h3>No click activity yet</h3>
                        <p>Start the bot to run your first round. Results and evidence videos will appear here.</p>
                    </div>
                ) : (
                    <table className="activity-table">
                        <colgroup>
                            <col style={{ width: '38px' }} />
                            <col style={{ width: '210px' }} />
                            <col style={{ width: '150px' }} />
                            <col style={{ width: '112px' }} />
                            <col style={{ width: '58px' }} />
                            <col style={{ width: '118px' }} />
                            <col />
                            <col style={{ width: '84px' }} />
                        </colgroup>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Website</th>
                                <th>Keyword</th>
                                <th>Status</th>
                                <th>Round</th>
                                <th>Date</th>
                                <th>Error</th>
                                <th>Video</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row: any) => (
                                <React.Fragment key={row._key}>
                                    <tr className={`activity-row${expandedRow === row._key ? ' expanded' : ''}`} onClick={() => setExpandedRow(expandedRow === row._key ? null : row._key)}>
                                        <td className="cell-muted">{row._no}</td>
                                        <td>
                                            <div className="website-cell">
                                                <span className="website-avatar">{(row.website || '?').replace(/^www\./, '').charAt(0).toUpperCase()}</span>
                                                <div>
                                                    <div className="cell-strong">{row.website || 'N/A'}</div>
                                                    <div className="cell-sub">{row.proxy && row.proxy !== 'N/A' ? row.proxy.replace(/^https?:\/\//, '') : 'No proxy'}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="cell-ellipsis" title={row.keyword}>{row.keyword || 'N/A'}</td>
                                        <td>
                                            <span className={`status-badge ${row.clicked ? 'success' : 'danger'}`}>
                                                <span className="badge-dot" />
                                                {row.clicked ? 'Clicked' : 'Not clicked'}
                                            </span>
                                        </td>
                                        <td className="cell-muted">{row.roundNo}</td>
                                        <td className="cell-muted cell-nowrap">{formatDate(row.date)}</td>
                                        <td className="cell-error" title={row.error || ''}>
                                            {!row.error || row.error === 'None' ? <span className="cell-muted">—</span> : row.error}
                                        </td>
                                        <td onClick={(event) => event.stopPropagation()}>
                                            <button className="video-btn" onClick={() => openVideo(row)} disabled={!row.campaignId} title="Watch round recording">
                                                <VideoIcon /> Watch
                                            </button>
                                        </td>
                                    </tr>
                                    {expandedRow === row._key && (
                                        <tr className="activity-detail-row">
                                            <td colSpan={8}>
                                                <div className="detail-grid">
                                                    <div><span>Campaign ID</span><strong>{row.campaignId || 'N/A'}</strong></div>
                                                    <div><span>Proxy</span><strong>{row.proxy || 'N/A'}</strong></div>
                                                    <div><span>User Agent</span><strong>{row.userAgent || 'N/A'}</strong></div>
                                                    <div><span>Screen Resolution</span><strong>{row.screenResolution || 'N/A'}</strong></div>
                                                    <div><span>Product Ads</span><strong>{row.isProductAds ? 'Yes' : 'No'}</strong></div>
                                                    <div><span>Error</span><strong>{row.error || 'None'}</strong></div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {scheduleOpen && (
                <div className="swb-modal-overlay" onClick={() => setScheduleOpen(false)}>
                    <div className="swb-modal schedule-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="swb-modal-header">
                            <div>
                                <h3>Schedule campaign</h3>
                                <p>Choose when the bot should start automatically.</p>
                            </div>
                            <button className="swb-modal-close" onClick={() => setScheduleOpen(false)}><CloseIcon /></button>
                        </div>
                        {scheduleError && <div className="activity-banner error">{scheduleError}</div>}
                        <div className="schedule-picker-wrap">
                            <DatePicker
                                showTimeSelect
                                selected={scheduleTime}
                                onChange={(newValue: any) => setScheduleTime(newValue)}
                                timeIntervals={5}
                                dateFormat="MMMM d, yyyy h:mm aa"
                                withPortal
                                todayButton="Today"
                                placeholderText="Select date and time"
                            />
                        </div>
                        <div className="swb-modal-actions">
                            <button className="swb-btn swb-btn-ghost" onClick={() => setScheduleOpen(false)}>Cancel</button>
                            <button className="swb-btn swb-btn-primary" onClick={confirmSchedule}>Schedule</button>
                        </div>
                    </div>
                </div>
            )}

            {videoModal && (
                <div className="swb-modal-overlay" onClick={() => setVideoModal(null)}>
                    <div className="swb-modal video-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="swb-modal-header">
                            <div>
                                <h3>Round video</h3>
                                <p>Round {videoModal.roundNo}{videoModal.campaignId ? ` · ${videoModal.campaignId}` : ''}</p>
                            </div>
                            <button className="swb-modal-close" onClick={() => setVideoModal(null)}><CloseIcon /></button>
                        </div>

                        {videoModal.files.length > 1 && (
                            <div className="video-tabs">
                                {videoModal.files.map((file, index) => (
                                    <button
                                        key={file}
                                        className={`video-tab${index === videoModal.index ? ' active' : ''}`}
                                        onClick={() => setVideoModal({ ...videoModal, index })}
                                    >
                                        {file}
                                    </button>
                                ))}
                            </div>
                        )}

                        {videoModal.loading ? (
                            <div className="video-placeholder">Loading recording...</div>
                        ) : videoModal.error ? (
                            <div className="video-placeholder error">{videoModal.error}</div>
                        ) : (
                            <video
                                key={videoSrc(videoModal)}
                                className="video-player"
                                src={videoSrc(videoModal)}
                                controls
                                autoPlay
                                playsInline
                                onError={() => setVideoModal({ ...videoModal, error: 'Unable to play this recording.' })}
                            />
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

const BrandIcon = () => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <path d="M5.8 8.6C5.8 6.56 7.46 4.9 9.5 4.9h5c2.04 0 3.7 1.66 3.7 3.7v4.1c0 2.6-2.1 4.7-4.7 4.7h-3c-2.6 0-4.7-2.1-4.7-4.7V8.6Z" stroke="currentColor" strokeWidth="1.65" />
        <circle cx="9.45" cy="10.1" r="1.05" fill="currentColor" />
        <circle cx="14.55" cy="10.1" r="1.05" fill="currentColor" />
    </svg>
);
