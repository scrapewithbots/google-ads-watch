import React from 'react';

import BrandMark from '../brand/BrandMark';
import { useUi } from '../Contexts/UiContext';

import './Titlebar.scss';

const WindowButton = ({ label, onClick, danger = false, children }: {
    label: string;
    onClick: () => void;
    danger?: boolean;
    children: React.ReactNode;
}) => (
    <button
        type="button"
        className={`titlebar-btn${danger ? ' titlebar-btn-danger' : ''}`}
        onClick={onClick}
        aria-label={label}
        title={label}
    >
        {children}
    </button>
);

export default function Titlebar() {
    const { currentMenu, sendUIDataToServer } = useUi();

    return (
        <header className="Titlebar">
            <div className="titlebar-brand">
                <span className="titlebar-logo"><BrandMark size={23} /></span>
                <span className="titlebar-name">scrapewithbots</span>
                <span className="titlebar-divider" />
                <span className="titlebar-product">Google Ads Watch</span>
            </div>

            <div className="titlebar-context">{currentMenu}</div>

            <div className="titlebar-actions">
                <WindowButton label="Minimize" onClick={() => sendUIDataToServer({ window: 'MAIN_WINDOW', action: 'MINIMIZE' })}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M2.5 7h9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                </WindowButton>
                <WindowButton label="Maximize" onClick={() => sendUIDataToServer({ window: 'MAIN_WINDOW', action: 'MAXIMIZE' })}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <rect x="2.5" y="2.5" width="9" height="9" rx="1.6" stroke="currentColor" strokeWidth="1.4" />
                    </svg>
                </WindowButton>
                <WindowButton label="Close" danger onClick={() => sendUIDataToServer({ window: 'MAIN_WINDOW', action: 'CLOSE' })}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                        <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                </WindowButton>
            </div>
        </header>
    );
}
