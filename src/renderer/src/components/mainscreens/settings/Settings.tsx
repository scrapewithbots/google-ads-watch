import React from 'react';

import BotSettings from './BotSettings';
import BrowserFingerPrints from './BrowserFingerprints/FingerPrintsContainer';
import WebsitesSettings from './Websites/Websites';
import KeywordsSettings from './Keywords/Keywords';

import './Settings.scss';

const tabs = [
    { label: 'Bot', content: <BotSettings />, icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17v3h3l5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2-2 2.3-2.3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
    )},
    { label: 'Browser Fingerprints', content: <BrowserFingerPrints />, icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M12 4a8 8 0 0 0-8 8v1M12 4a8 8 0 0 1 8 8v1M7.5 20a12 12 0 0 1-1.5-6 6 6 0 0 1 12 0 11 11 0 0 1-1.5 5.8M12 8a6 6 0 0 0-6 6M12 8a6 6 0 0 1 6 6M12 12a2 2 0 0 0-2 2v2M15 16a8 8 0 0 0 .5-2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
    )},
    { label: 'Websites', content: <WebsitesSettings />, icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.7" /><path d="M3.8 12h16.4M12 3.5c2.2 2.4 3.3 5.2 3.3 8.5s-1.1 6.1-3.3 8.5c-2.2-2.4-3.3-5.2-3.3-8.5s1.1-6.1 3.3-8.5Z" stroke="currentColor" strokeWidth="1.7" /></svg>
    )},
    { label: 'Keywords', content: <KeywordsSettings />, icon: (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.7" /><path d="m15.5 15.5 4.5 4.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
    )},
];

export default function Settings() {
    const [value, setValue] = React.useState(0);

    return (
        <div className="settings-container">
            <div className="settings-header">
                <div>
                    <h2>Settings</h2>
                    <p>Configure bot behavior, browser fingerprints, target websites and keywords.</p>
                </div>
            </div>

            <div className="settings-tabs" role="tablist">
                {tabs.map((tab, index) => (
                    <button
                        key={tab.label}
                        type="button"
                        role="tab"
                        aria-selected={value === index}
                        className={`settings-tab${value === index ? ' active' : ''}`}
                        onClick={() => setValue(index)}
                    >
                        {tab.icon}
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="settings-panel">
                <div className="settings-panel-inner">{tabs[value].content}</div>
            </div>
        </div>
    );
}
