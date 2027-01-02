import React from 'react';
import { BrowserRouter, Route, Routes } from "react-router-dom";

import './App.scss';

import { UiProvider } from './components/Contexts/UiContext';
import { SettingsProvider, useSettings } from './components/Contexts/SettingsContext';
import { BotProvider } from './components/Contexts/BotContext';
import { KeygenLicenseProvider } from './components/Contexts/KeygenLicenseContext';

import Titlebar from './components/titlebar/Titlebar';
import Sidebar from './components/sidebar/Sidebar';
import BrandMark from './components/brand/BrandMark';
import MainScreensContainer from './components/mainscreens/MainScreensContainer';
import LogsScreen from './components/logs/Logs';
import LicenseScreen from './components/LicenseScreen/LicenseScreen';
import { MainProvider } from './components/Contexts/MainContext';

const RouterManagerDev = () => {
  console.log('%c[App]', 'color: #00ff00; font-weight: bold;', 'Development.');
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/logs" element={<LogsScreen />} />
        <Route path="/" element={<Application />} />
        <Route element={<h1>Screen Error In GAB</h1>} />
      </Routes>
    </BrowserRouter>
  );
}

const RouterManagerProd = () => {
  console.log('%c[App]', 'color: #00ff00; font-weight: bold;', 'Production.');
  console.log({ hash: window.location.hash })
  if (window.location.hash.includes("logs")) {
    return <LogsScreen />
  } else {
    return <Application />
  }
}

function App() {
  return (
    <div className="App">
      <UiProvider>
        <MainProvider>
          <KeygenLicenseProvider>
            <SettingsProvider>
              <BotProvider>
                {process.env.NODE_ENV === 'development' ? <RouterManagerDev /> : <RouterManagerProd />}
              </BotProvider>
            </SettingsProvider>
          </KeygenLicenseProvider>
        </MainProvider>
      </UiProvider>
    </div>
  );
}

const Application = () => {
  const { settingsLoaded, licenseActivated } = useSettings();
  React.useEffect(() => {
    console.log("Settings Loaded.");
  }, [settingsLoaded]);

  if (!settingsLoaded)
    return <LoadingScreen />;
  else if (!licenseActivated)
    return <LicenseScreen />;
  else
    return <GABScreen />;
}

const LoadingScreen = () => {
  const { settingsLoadedProgress } = useSettings();
  const progress = Math.max(0, Math.min(100, Number(settingsLoadedProgress) || 0));
  return (
    <div className="loading-shell">
      <Titlebar />
      <div className="loading-screen">
        <div className="loading-mark"><BrandMark size={38} /></div>
        <div className="loading-brand">scrapewithbots</div>
        <div className="loading-product">Google Ads Watch</div>
        <div className="loading-bar">
          <div className="loading-bar-fill" style={{ width: `${progress}%` }} />
        </div>
        <div className="loading-caption">Preparing your workspace · {progress}%</div>
      </div>
    </div>
  );
}

const GABScreen = () => {
  return (
    <div className="app-shell">
      <Titlebar />
      <div className="app-body">
        <Sidebar />
        <main className="app-main">
          <MainScreensContainer />
        </main>
      </div>
    </div>
  );
}

export default App;
