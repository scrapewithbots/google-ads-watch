import React from 'react'
import { motion } from "framer-motion";
import TableContainer from '@material-ui/core/TableContainer';

import DataGridAds from './DataGrid'

import './Statistics.scss'
import { useBot } from '../../Contexts/BotContext';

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
  const { statData } = useBot();
  function convertHMS(value: string) {
    const sec = parseInt(value, 10); // convert value to number if it's string
    let hours: any = Math.floor(sec / 3600); // get hours
    let minutes: any = Math.floor((sec - (hours * 3600)) / 60); // get minutes
    let seconds: any = sec - (hours * 3600) - (minutes * 60); //  get seconds
    // add 0 if value < 10; Example: 2 => 02
    if (hours < 10) { hours = "0" + hours; }
    if (minutes < 10) { minutes = "0" + minutes; }
    if (seconds < 10) { seconds = "0" + seconds; }
    return hours + ':' + minutes + ':' + seconds; // Return is HH : MM : SS
  }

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

        <div className="stats-row">
          <div
            className="main-stat">
            <div className="stat-name">Bot Running Time</div>
            <div className="stat-value">{convertHMS(statData.botRunningTimeInSeconds)}</div>
          </div>

          <div
            className="main-stat ">
            <div className="stat-name">Proxy</div>
            <div className="stat-value small-font">{statData.proxy}</div>
          </div>

          <div
            className="main-stat">
            <div className="stat-name">Round No</div>
            <div className="stat-value">{statData.roundNo}</div>
          </div>
        </div>


        <div className="stats-row">
          <div
            className="main-stat">
            <div className="stat-name">Keyword</div>
            <div className="stat-value">{statData.keyword}</div>
          </div>

          <div
            className="main-stat">
            <div className="stat-name">User Agent</div>
            <div className="stat-value small-font">{statData.userAgent}</div>
          </div>

          <div
            className="main-stat">
            <div className="stat-name">Screen Resolution</div>
            <div className="stat-value">{statData.screenResolution}</div>
          </div>
        </div>

      </motion.div>

      <div className="stats-main-table-container">
        <TableContainer className="stats-table-container">
          <DataGridAds />
        </TableContainer>
      </div>

    </motion.div>
  )
}
