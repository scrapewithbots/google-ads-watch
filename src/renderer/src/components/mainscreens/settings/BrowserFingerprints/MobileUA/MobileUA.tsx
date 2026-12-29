import React from 'react'
import DataGridUA from './DataGrid'
import { motion } from "framer-motion";

import './MobileUA.scss'

export default function MobileUA() {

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
            className="mobile-ua">
            <DataGridUA />
        </motion.div>
    )
}
