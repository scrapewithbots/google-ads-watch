import React from 'react'
import { motion } from "framer-motion";

import { useUi } from '../Contexts/UiContext'

import Navigation from './Navigation'
import MenuToggle from './MenuToggle'

import './Sidebar.scss'

const sidebar = {
  open: (height = 1000) => ({
    clipPath: `circle(${height * 2 + 200}px at 40px 40px)`,
    transition: {
      type: "spring",
      stiffness: 20,
      restDelta: 2,
    }
  }),
  closed: {
    clipPath: "circle(30px at 40px 40px)",
    transition: {
      delay: 0.5,
      type: "spring",
      stiffness: 400,
      damping: 40
    }
  }
};

export default function Sidebar() {

  const { isSidebarOpen, sidebarToggle } = useUi();

  return (
    <motion.nav
      initial={false}
      animate={isSidebarOpen ? "open" : "closed"}
    >
      <motion.div
        className="sidebarBackground" variants={sidebar} />
      <Navigation />
      <MenuToggle toggle={() => sidebarToggle()} />
    </motion.nav>
  )
}
