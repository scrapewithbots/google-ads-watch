import * as React from "react";
import { motion } from "framer-motion";

import './MenuItem.scss'

import { useUi, IMenu } from '../Contexts/UiContext'
import { OverridableComponent } from "@material-ui/core/OverridableComponent";
import { SvgIconTypeMap } from "@material-ui/core";

interface IMenuItem {
  text: IMenu,
  icon: OverridableComponent<SvgIconTypeMap>,
}

const variants = {
  open: {
    y: 0,
    opacity: 1,
    display: "flex"
  },
  closed: {
    y: 50,
    opacity: 0,
    display: "none",
    transition: {
      display: {
        delay: 0.5
      }
    }
  }
};

export const MenuItem = ({ icon: Icon, text }: IMenuItem) => {

  const { setCurrentMenu, sidebarToggle } = useUi();
  const handleMenuClick = () => {
    setCurrentMenu(text)
    sidebarToggle()
  }

  return (
    <motion.li
      className='menu-container'
      variants={variants}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.95 }}
      onClick={handleMenuClick}
    >
      <Icon className='icon-placeholder' />
      <div className="text-placeholder">{text}</div>
    </motion.li>
  );
};

export default MenuItem;