import React from 'react';
import { Grid } from 'react-loading-icons'
import { BrowserRouter, Route, Routes } from "react-router-dom";

import './App.scss';

import { UiProvider } from './components/Contexts/UiContext';
import { SettingsProvider, useSettings } from './components/Contexts/SettingsContext';
import { BotProvider } from './components/Contexts/BotContext';
import { KeygenLicenseProvider } from './components/Contexts/KeygenLicenseContext';

import Titlebar from './components/titlebar/Titlebar';
import Sidebar from './components/sidebar/Sidebar';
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
  return <div className="loading-screen">
    <Grid />
    <h1>Loading Google Adword Bot {settingsLoadedProgress}%</h1>
  </div>
}

const GABScreen = () => {
  return <>
    <Titlebar />
    <Sidebar />
    <MainScreensContainer />
  </>
}

export default App;
