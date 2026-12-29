import React from 'react'
import { AnimatePresence } from 'framer-motion'
import './MainScreensContainer.scss'

import { useUi } from '../Contexts/UiContext'

import Statistics from './dashboard/Statistics'
import Settings from './settings/Settings'
import Proxies from './proxies/Proxies'
import Analytics from './analytics/Analytics'

export default function MainScreensContainer() {

    const { currentMenu } = useUi();

    return (
        <div className="MainScreensContainer">
            <AnimatePresence exitBeforeEnter>
                {currentMenu === "Dashboard" && <Statistics key="current-menu-0" />}
                {currentMenu === "Settings" && <Settings key="current-menu-1" />}
                {currentMenu === "Proxies" && <Proxies key="current-menu-2" />}
                {currentMenu === "Analytics" && <Analytics key="current-menu-3" />}
            </AnimatePresence>
        </div>
    )
}

