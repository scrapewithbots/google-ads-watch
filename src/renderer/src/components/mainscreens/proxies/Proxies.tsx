import React from 'react'
import ProxiesDataGrid from './DataGrid'
import { motion } from "framer-motion";

import './Proxies.scss'

export const parseProxy = (entry: string) => {
    const parts = entry.split("://");
    const restOfUrl = parts[1];
    const protocol = parts[0] === "socks" ? "socks" : parts[0];
    const { hostname, port, username, password } = new URL(`http://${restOfUrl}`);
    const privateProxy = (username && password) ? true : false;
    return { protocol, hostname, port, privateProxy, username, password };
}

export default function Proxies() {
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
            className="proxies-main-container">
            <div className="bg-design"></div>
            <ProxiesDataGrid />
        </motion.div>
    )
}
