import React from 'react'
import { motion, AnimatePresence } from "framer-motion";
import AppBar from '@material-ui/core/AppBar';
import Tabs from '@material-ui/core/Tabs';
import Tab from '@material-ui/core/Tab';
import FingerprintIcon from '@material-ui/icons/Fingerprint';
import BuildIcon from '@material-ui/icons/Build';
import LanguageIcon from '@mui/icons-material/Language';
import SearchIcon from '@mui/icons-material/Search';

import './Settings.scss'

import BotSettings from './BotSettings'
import BrowserFingerPrints from './BrowserFingerprints/FingerPrintsContainer'
import WebsitesSettings from './Websites/Websites'
import KeywordsSettings from './Keywords/Keywords'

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

function TabPanel(props: any) {
  const { children, value, index, ...other } = props;

  return (
    <div className="tab-container"
      role="tabpanel"
      hidden={value !== index}
      id={`simple-tabpanel-${index}`}
      aria-labelledby={`simple-tab-${index}`}
      {...other}
    >
      <AnimatePresence exitBeforeEnter>
        {value === index && (
          <motion.div
            variants={ContainerVariant}
            initial={"statOut"}
            animate={"statIn"}
            exit={"exit"}
            className="tab-actual-container">
            {children}
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

// TabPanel.propTypes = {
//   children: PropTypes.node,
//   index: PropTypes.any.isRequired,
//   value: PropTypes.any.isRequired,
// };

function a11yProps(index: number) {
  return {
    id: `simple-tab-${index}`,
    'aria-controls': `simple-tabpanel-${index}`,
  };
}

export default function Settings() {

  const [value, setValue] = React.useState(0);

  const handleChange = (event: React.ChangeEvent<{}>, newValue: any) => {
    setValue(newValue);
  };

  return (
    <motion.div
      variants={ContainerVariant}
      initial={"statOut"}
      animate={"statIn"}
      exit={"exit"}
      className="settings-container">

      {/* <h1 className="main-screen-heading">Settings</h1> */}
      <div className="bg-design"></div>

      <motion.div
        variants={variants}
        className="settings">

        <AppBar className="appbar" position="static">
          <Tabs centered TabIndicatorProps={{ style: { background: '#fff' } }} value={value} onChange={handleChange} aria-label="simple tabs example">
            <Tab icon={<BuildIcon />} label="Bot" {...a11yProps(0)} />
            <Tab icon={<FingerprintIcon />} label="Browser Fingerprints" {...a11yProps(1)} />
            <Tab icon={<LanguageIcon />} label="Websites" {...a11yProps(2)} />
            <Tab icon={<SearchIcon />} label="Keywords" {...a11yProps(3)} />
          </Tabs>
        </AppBar>

        <TabPanel value={value} index={0}>
          <BotSettings />
        </TabPanel>

        <TabPanel value={value} index={1}>
          <BrowserFingerPrints />
        </TabPanel>

        <TabPanel value={value} index={2}>
          <WebsitesSettings />
        </TabPanel>
        
        <TabPanel value={value} index={3}>
          <KeywordsSettings />
        </TabPanel>

      </motion.div>

    </motion.div>
  )
}
