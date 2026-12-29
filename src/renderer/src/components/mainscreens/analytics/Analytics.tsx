import React from 'react'
import { motion } from "framer-motion";

import './Analytics.scss'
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

export default function Analytics() {

  const { clickStatsRows } = useBot();
  const websites = clickStatsRows.map((row) => row.website);
  const uniqueWebsites = Array.from(new Set(websites));

  const statsByWebsite = uniqueWebsites.map((website) => {
    const statsOfWebsite = clickStatsRows.filter((row) => row.website === website).sort((x, y) => x.date > y.date ? -1 : 1);
    return {
      name: website,
      totalClicks: statsOfWebsite.length,
      totalSuccessClicks: statsOfWebsite.filter((row) => row.clicked === true).length,
      totalFailedClicks: statsOfWebsite.filter((row) => row.clicked === false).length,
      lastRound: statsOfWebsite[0]
    }
  })

  return (
    <motion.div
      variants={ContainerVariant}
      initial={"statOut"}
      animate={"statIn"}
      exit={"exit"}
      className="analytics-container">

      <div className="bg-design"></div>

      <motion.div
        variants={variants}
        className="analytics">

        <h1>Website Analytics</h1>

        <div className="analytics-website-container">
          {React.Children.toArray(
            statsByWebsite.map((website) => (
              <div className="analytics-item">

                <div className="website-name">
                  {/* <label>Website</label> */}
                  <h3>
                    <img src={`https://www.google.com/s2/favicons?domain=${website.name}`} alt="" height={20} width={20} />
                    {website.name === "N/A" ? "Round Crashes" : website.name}
                  </h3>
                </div>

                <table>
                  <tr>
                    <th>Total Clicks</th>
                    <th>Success Clicks</th>
                    <th>Failed Clicks</th>
                  </tr>
                  <tr>
                    <td>{website.totalClicks}</td>
                    <td className='success-clicks'>{website.totalSuccessClicks}</td>
                    <td className='failed-clicks'>{website.totalFailedClicks}</td>
                  </tr>
                </table>

                <div className="website-last-click">
                  <label>Last Round: <span>{website.lastRound.date.toLocaleString()}</span></label>
                  <label>Last Click: {
                    website.lastRound.clicked === true ?
                      <span className="success">Success</span> :
                      <span className="failed">Failed</span>
                  }</label>
                </div>

              </div>
            ))
          )}
        </div>

      </motion.div>

    </motion.div>
  )
}
