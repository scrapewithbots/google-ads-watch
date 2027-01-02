import * as React from "react";

import { IMenu } from '../Contexts/UiContext';
import MenuItem from "./MenuItem";
import './Navigation.scss';

const icons = {
    dashboard: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <rect x="3.5" y="3.5" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.7" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.7" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.7" />
            <rect x="13.5" y="13.5" width="7" height="7" rx="2" stroke="currentColor" strokeWidth="1.7" />
        </svg>
    ),
    settings: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" stroke="currentColor" strokeWidth="1.7" />
            <path d="M19.1 13.2a7.7 7.7 0 0 0 .05-2.2l1.6-1.25-1.8-3.1-1.9.75a7.7 7.7 0 0 0-1.9-1.1L14.8 4h-3.6l-.35 2.3a7.7 7.7 0 0 0-1.9 1.1l-1.9-.75-1.8 3.1L6.85 11a7.7 7.7 0 0 0 0 2.2l-1.6 1.25 1.8 3.1 1.9-.75a7.7 7.7 0 0 0 1.9 1.1l.35 2.3h3.6l.35-2.3a7.7 7.7 0 0 0 1.9-1.1l1.9.75 1.8-3.1-1.6-1.25Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
    ),
    proxies: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.7" />
            <path d="M3.8 12h16.4M12 3.5c2.2 2.4 3.3 5.2 3.3 8.5s-1.1 6.1-3.3 8.5c-2.2-2.4-3.3-5.2-3.3-8.5s1.1-6.1 3.3-8.5Z" stroke="currentColor" strokeWidth="1.7" />
        </svg>
    ),
    analytics: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path d="M5 19V11M12 19V5M19 19v-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
    ),
};

const navigationMenus: Array<{ text: IMenu; icon: React.ReactNode }> = [
    { icon: icons.dashboard, text: "Dashboard" },
    { icon: icons.settings, text: "Settings" },
    { icon: icons.proxies, text: "Proxies" },
    { icon: icons.analytics, text: "Analytics" },
];

const Navigation = () => (
    <ul className="menus-container">
        <li className="menus-label">Workspace</li>
        {navigationMenus.map((menu) => (
            <MenuItem
                key={`menu-${menu.text}`}
                icon={menu.icon}
                text={menu.text}
            />
        ))}
    </ul>
);

export default Navigation;
