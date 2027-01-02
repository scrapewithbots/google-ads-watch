import React from 'react';
import './Analytics.scss';
import { useBot } from '../../Contexts/BotContext';

export default function Analytics() {
    const { clickStatsRows } = useBot();

    const statsByWebsite = Array.from(new Set(clickStatsRows.map((row) => row.website || 'N/A')))
        .map((website) => {
            const statsOfWebsite = clickStatsRows
                .filter((row) => (row.website || 'N/A') === website)
                .sort((x, y) => (new Date(y.date).getTime() || 0) - (new Date(x.date).getTime() || 0));
            const success = statsOfWebsite.filter((row) => row.clicked === true).length;
            const failed = statsOfWebsite.filter((row) => row.clicked === false).length;
            return {
                name: website,
                totalClicks: statsOfWebsite.length,
                totalSuccessClicks: success,
                totalFailedClicks: failed,
                lastRound: statsOfWebsite[0],
            };
        })
        .sort((a, b) => b.totalClicks - a.totalClicks);

    const totalRounds = clickStatsRows.length;
    const totalSuccess = clickStatsRows.filter((row) => row.clicked === true).length;
    const totalFailed = totalRounds - totalSuccess;
    const successRate = totalRounds > 0 ? Math.round((totalSuccess / totalRounds) * 100) : 0;

    return (
        <div className="analytics-container">
            <div className="analytics-header">
                <div>
                    <h2>Analytics</h2>
                    <p>Performance overview by target website and round outcomes.</p>
                </div>
            </div>

            <div className="analytics-summary">
                <div className="analytics-summary-card">
                    <span>Websites tracked</span>
                    <strong>{statsByWebsite.length}</strong>
                </div>
                <div className="analytics-summary-card">
                    <span>Total rounds</span>
                    <strong>{totalRounds}</strong>
                </div>
                <div className="analytics-summary-card success">
                    <span>Successful clicks</span>
                    <strong>{totalSuccess}</strong>
                </div>
                <div className="analytics-summary-card danger">
                    <span>Failed rounds</span>
                    <strong>{totalFailed}</strong>
                </div>
                <div className="analytics-summary-card accent">
                    <span>Success rate</span>
                    <strong>{successRate}%</strong>
                </div>
            </div>

            {statsByWebsite.length === 0 ? (
                <div className="analytics-empty">
                    <div className="analytics-empty-icon">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                            <path d="M5 19V11M12 19V5M19 19v-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                        </svg>
                    </div>
                    <h3>No analytics yet</h3>
                    <p>Run a campaign and website performance will appear here automatically.</p>
                </div>
            ) : (
                <div className="analytics-grid">
                    {statsByWebsite.map((website) => {
                        const rate = website.totalClicks > 0 ? Math.round((website.totalSuccessClicks / website.totalClicks) * 100) : 0;
                        const lastDate = website.lastRound?.date ? new Date(website.lastRound.date) : null;
                        const lastDateLabel = lastDate && !Number.isNaN(lastDate.getTime()) ? lastDate.toLocaleString() : 'N/A';
                        return (
                            <div className="analytics-card" key={website.name}>
                                <div className="analytics-card-head">
                                    <span className="analytics-avatar">{(website.name === 'N/A' ? '!' : website.name.replace(/^www\./, '').charAt(0)).toUpperCase()}</span>
                                    <div className="analytics-card-title">
                                        <h3>{website.name === 'N/A' ? 'Round Crashes' : website.name}</h3>
                                        <span>{website.totalClicks} total rounds</span>
                                    </div>
                                </div>

                                <div className="analytics-metrics">
                                    <div>
                                        <span>Total</span>
                                        <strong>{website.totalClicks}</strong>
                                    </div>
                                    <div className="ok">
                                        <span>Success</span>
                                        <strong>{website.totalSuccessClicks}</strong>
                                    </div>
                                    <div className="bad">
                                        <span>Failed</span>
                                        <strong>{website.totalFailedClicks}</strong>
                                    </div>
                                </div>

                                <div className="analytics-rate">
                                    <div className="analytics-rate-head">
                                        <span>Success rate</span>
                                        <strong>{rate}%</strong>
                                    </div>
                                    <div className="analytics-rate-track">
                                        <div className="analytics-rate-fill" style={{ width: `${rate}%` }} />
                                    </div>
                                </div>

                                <div className="analytics-last">
                                    <div>
                                        <span>Last round</span>
                                        <strong>{lastDateLabel}</strong>
                                    </div>
                                    <div>
                                        <span>Last click</span>
                                        <strong className={website.lastRound?.clicked ? 'ok' : 'bad'}>
                                            {website.lastRound?.clicked ? 'Success' : 'Failed'}
                                        </strong>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
