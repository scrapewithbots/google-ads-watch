import React from 'react'
import { motion } from "framer-motion";

import MinimizeIcon from '@material-ui/icons/Minimize';
import CheckBoxOutlineBlankIcon from '@material-ui/icons/CheckBoxOutlineBlank';
import CancelIcon from '@material-ui/icons/Cancel';
import { useUi } from '../Contexts/UiContext'


import './Titlebar.scss';

export default function Titlebar() {

    const { currentMenu, sendUIDataToServer } = useUi();

    return (
        <div className="Titlebar">

            <div className="title">
                {currentMenu}
            </div>

            <div className="title-actions">

                <motion.div
                    onClick={() => sendUIDataToServer({ window: "MAIN_WINDOW", action: "MINIMIZE"})}
                    whileHover={{ rotate: "360deg" }}
                    transition={{ duration: 0.5 }}
                    className="title-action">
                    <MinimizeIcon />
                </motion.div>

                <motion.div
                    onClick={() => sendUIDataToServer({ window: "MAIN_WINDOW", action: "MAXIMIZE"})}
                    whileHover={{ rotate: "360deg" }}
                    transition={{ duration: 0.5 }}
                    className="title-action">
                    <CheckBoxOutlineBlankIcon />
                </motion.div>

                <motion.div
                    onClick={() => sendUIDataToServer({ window: "MAIN_WINDOW", action: "CLOSE"})}
                    whileHover={{ rotate: "360deg", color: "#FF0000" }}
                    transition={{ duration: 0.5 }}
                    className="title-action">
                    <CancelIcon />
                </motion.div>

            </div>

        </div>
    )
}
