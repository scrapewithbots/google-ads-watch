import React from 'react';

import { useBot } from '../Contexts/BotContext';
import { useSettings } from '../Contexts/SettingsContext';
import Navigation from './Navigation';

import './Sidebar.scss';

const Sidebar = () => {
    const { condition } = useBot();
    const { botSettings, licenseActivated } = useSettings();
    const engine = botSettings?.browserEngine === 'camoufox' ? 'Camoufox' : 'Chrome';
    const running = condition === 'RUNNING' || condition === 'STARTING';

    return (
        <aside className="sidebar">
            <Navigation />

            <div className="sidebar-footer">
                <div className="sidebar-status-card">
                    <div className="sidebar-status-row">
                        <span className={`status-dot${running ? ' running' : ''}`} />
                        <span className="sidebar-status-label">Bot status</span>
                        <span className="sidebar-status-value">{condition}</span>
                    </div>
                    <div className="sidebar-status-row">
                        <span className="status-dot muted" />
                        <span className="sidebar-status-label">Engine</span>
                        <span className="sidebar-status-value">{engine}</span>
                    </div>
                    <div className="sidebar-status-row">
                        <span className={`status-dot${licenseActivated ? ' success' : ' muted'}`} />
                        <span className="sidebar-status-label">License</span>
                        <span className="sidebar-status-value">{licenseActivated ? 'Active' : 'Inactive'}</span>
                    </div>
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
