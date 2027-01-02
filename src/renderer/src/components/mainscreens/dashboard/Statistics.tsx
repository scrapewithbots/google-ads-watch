import React from 'react';
import DataGridAds from './DataGrid';
import './Statistics.scss';
import { useBot } from '../../Contexts/BotContext';

const formatHMS = (value: string) => {
    const sec = parseInt(value, 10) || 0;
    let hours: any = Math.floor(sec / 3600);
    let minutes: any = Math.floor((sec - (hours * 3600)) / 60);
    let seconds: any = sec - (hours * 3600) - (minutes * 60);
    if (hours < 10) hours = '0' + hours;
    if (minutes < 10) minutes = '0' + minutes;
    if (seconds < 10) seconds = '0' + seconds;
    return `${hours}:${minutes}:${seconds}`;
};

const StatCard = ({ label, value, hint, mono = false, compact = false, accent = 'default' }: {
    label: string;
    value: React.ReactNode;
    hint?: string;
    mono?: boolean;
    compact?: boolean;
    accent?: 'default' | 'orange' | 'green';
}) => (
    <div className={`stat-card accent-${accent}`}>
        <div className="stat-label">{label}</div>
        <div className={`stat-value${mono ? ' mono' : ''}${compact ? ' compact' : ''}`} title={typeof value === 'string' ? value : undefined}>
            {value || 'N/A'}
        </div>
        {hint && <div className="stat-hint">{hint}</div>}
    </div>
);

export default function Statistics() {
    const { statData, condition } = useBot();
    const round = parseInt(statData.roundNo, 10);
    const total = parseInt(statData.totalRounds, 10);
    const progress = Number.isFinite(round) && Number.isFinite(total) && total > 0
        ? Math.min(100, Math.max(0, (round / total) * 100))
        : 0;
    const running = condition === 'RUNNING' || condition === 'STARTING';
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

    return (
        <div className="statistics-container">
            <div className="dashboard-header">
                <div>
                    <div className="dashboard-date">{today}</div>
                    <h1 className="dashboard-title">Dashboard</h1>
                    <p className="dashboard-subtitle">Monitor your campaign, target clicks and review evidence recordings.</p>
                </div>
                <div className={`condition-pill ${condition.toLowerCase()}`}>
                    <span className={`status-dot${running ? ' running' : ''}`} />
                    {condition}
                </div>
            </div>

            <div className="dashboard-stats-grid">
                <StatCard label="Bot Running Time" value={formatHMS(statData.botRunningTimeInSeconds)} hint="Current session" accent="orange" />
                <StatCard
                    label="Round"
                    value={statData.roundNo === 'N/A' ? 'N/A' : `${statData.roundNo}${statData.totalRounds !== 'N/A' ? ` / ${statData.totalRounds}` : ''}`}
                    hint={total > 0 ? `${Math.round(progress)}% complete` : 'Not active'}
                    accent={running ? 'green' : 'default'}
                />
                <StatCard label="Keyword" value={statData.keyword} hint="Current search query" />
                <StatCard label="Proxy" value={(statData.proxy || 'N/A').replace(/^https?:\/\//, '')} hint="Active exit" mono compact />
                <StatCard label="User Agent" value={statData.userAgent} hint="Browser identity" compact />
                <StatCard label="Screen Resolution" value={statData.screenResolution} hint="Viewport" />
            </div>

            {total > 0 && (
                <div className="campaign-progress-card">
                    <div className="campaign-progress-head">
                        <span>Campaign progress</span>
                        <strong>{Number.isFinite(round) ? round : 0} / {total} rounds</strong>
                    </div>
                    <div className="campaign-progress-track">
                        <div className="campaign-progress-fill" style={{ width: `${progress}%` }} />
                    </div>
                </div>
            )}

            <div className="dashboard-table-section">
                <DataGridAds />
            </div>
        </div>
    );
}
