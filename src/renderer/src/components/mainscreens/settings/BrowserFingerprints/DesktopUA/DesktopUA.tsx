import React from 'react'
import DataGridUA from './DataGrid'
import { motion } from "framer-motion";

import './DesktopUA.scss'

export default function DesktopUA() {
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
            className="desktop-ua">
            <DataGridUA />
        </motion.div>
    )
}
