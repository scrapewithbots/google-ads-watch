import React from 'react'
import ScreenResolutionsDataGrid from './DataGrid'
import { motion } from "framer-motion";

import './ScreenResolutions.scss'

export default function ScreenResolutions() {
    const varients = {
        initial: {
            y: "-10vh",
            opacity: 0
        },
        stable: {
            opacity: 1,
            y: 0
        }
    }

    return (
        <motion.div
            initial={"initial"}
            animate={"stable"}
            variants={varients}
            className="screen-resolutions">
            <ScreenResolutionsDataGrid />
        </motion.div>
    )
}
