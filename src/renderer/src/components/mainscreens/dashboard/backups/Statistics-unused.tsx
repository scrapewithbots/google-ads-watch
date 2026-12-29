import React from 'react'
import { motion } from "framer-motion";

import './Statistics-unused.scss'

import StickyHeadTable from './StatsTable'

const ContainerVariant = {
  statOut: { x: "-100vw" },
  statIn: {
    x: 0,
    transition: {
      delayChildren: 0.5,
    }
  },
  exit: {
    x: "100vw",
    opacity: 0,
    transition: {
      duration: 0.3
    }
  }
}

const variants = {
  statOut: {
    y: -100,
    opacity: 0,
  },
  statIn: {
    y: 0,
    opacity: 1,
  }
};
export default function Statistics() {
  return (
    <motion.div
      variants={ContainerVariant}
      initial={"statOut"}
      animate={"statIn"}
      exit={"exit"}
      className="statistics-container">

      <div className="bg-design"></div>

      {/* <h1 className="main-screen-heading">Dashboard</h1> */}

      <motion.div
        variants={variants}
        className="main-statistics">

        <div
          className="main-stat">
          <div className="stat-name">Bot Running Time</div>
          <div className="stat-value">5:00</div>
        </div>

        <div
          className="main-stat">
          <div className="stat-name">Current Proxy</div>
          <div className="stat-value">http//:12.134.12:00
            @uname:pass</div>
        </div>

        <div
          className="main-stat">
          <div className="stat-name">Round No</div>
          <div className="stat-value">1</div>
        </div>

      </motion.div>

      <div className="stats-table-container">
        <StickyHeadTable />

        {/* {
          Array(80).fill("Running").map(e => <tr><td>e</td></tr>)
        } */}

      </div>

      {/* <div className="bx2">
        {
          Array(80).fill("Running").map(e => <tr><td>e</td></tr>)
        }

      </div> */}

    </motion.div>
  )
}
