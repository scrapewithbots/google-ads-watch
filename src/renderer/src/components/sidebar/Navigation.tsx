import * as React from "react";
import { motion } from "framer-motion";

import DashboardIcon from '@material-ui/icons/Dashboard';
import SettingsIcon from '@material-ui/icons/Settings';
import VpnLockIcon from '@material-ui/icons/VpnLock';
// import NotesIcon from '@material-ui/icons/Notes';
import LeaderboardIcon from '@mui/icons-material/Leaderboard';

import { IMenu } from '../Contexts/UiContext'
import { OverridableComponent } from "@material-ui/core/OverridableComponent";
import { SvgIconTypeMap } from "@material-ui/core";

import MenuItem from "./MenuItem";
import './Navigation.scss'

const variants = {
    open: {
        transition: { staggerChildren: 0.07, delayChildren: 0.2 }
    },
    closed: {
        transition: { staggerChildren: 0.05, staggerDirection: -1 }
    }
};

interface INavigationMenu {
    text: IMenu,
    icon: OverridableComponent<SvgIconTypeMap>,
}

const navigationMenus: INavigationMenu[] = [
    { icon: DashboardIcon, text: "Dashboard" },
    { icon: SettingsIcon, text: "Settings" },
    { icon: VpnLockIcon, text: "Proxies" },
    { icon: LeaderboardIcon as OverridableComponent<SvgIconTypeMap> , text: "Analytics"}
    // { icon: NotesIcon, text: "Logs" }
]

const Navigation = () => (
    <motion.ul
        className="menus-container"
        variants={variants}>
        {navigationMenus.map((menu: INavigationMenu) => (
            <MenuItem
                key={`menu-${menu.text}`}
                icon={menu.icon}
                text={menu.text}
            />
        ))}
    </motion.ul>
);

export default Navigation;