import { app, BrowserWindow, dialog, ipcMain, protocol, net } from 'electron';
import * as settings from 'electron-settings';
import * as path from 'path';
import * as fs from 'fs';
import { pathToFileURL } from 'url';
import { Browser } from 'puppeteer';
import log from 'electron-log';

import { IClickStats, TBotServerEvents, TMainServerEvents, TSettingsType, TUIServerEvents} from'./types/types';
import { GoogleAdwordBot } from './adword-bot';
import { stopCamoufoxRunner } from './adword-bot/camoufoxRunner';
import { isLicenseValid, validateLicenseKey, activateLicenseMachine, getLicenseState } from './license';
import { GAB_Logger } from './logger/logs';
import { GAB_Communicator } from './communicator/communicator';
import { getDeviceId, getDiskSpace } from './helpers/helpers';
import ClickStats from './database/models/clickstats.model';
import { IConfig } from './adword-bot/types';

// import installExtension, { REACT_DEVELOPER_TOOLS } from "electron-devtools-installer";

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'gab-video',
    privileges: { standard: true, secure: true, stream: true, supportFetchAPI: true, bypassCSP: true }
  }
]);

class MainApp {

  private mainWindow: BrowserWindow | null = null;
  private logWindow: BrowserWindow | null = null;
  private readonly b = { browser: null } as { browser: Browser | null };
  private readonly comm = GAB_Communicator.getInstance();
  private readonly logger = GAB_Logger.getInstance();

  constructor() {

    app.once('ready', async () => {

      try {

        protocol.handle('gab-video', async (request) => {
          try {
            const url = new URL(request.url);
            const relative = decodeURIComponent(url.pathname).replace(/^\/+/, '');
            const base = path.resolve(app.getPath('appData'), app.getName(), 'recordings');
            const filePath = path.resolve(base, relative);
            if (!filePath.startsWith(base + path.sep) || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
              return new Response('Not found', { status: 404 });
            }
            return net.fetch(pathToFileURL(filePath).toString());
          } catch {
            return new Response('Error', { status: 500 });
          }
        });

        try {
          log.log("App is ready! Creating Log Window.")
          this.logWindow = await this.createLogWindow();
          log.log("Log Window created!")
        } catch (error) {
          log.error("Error creating log window: " + error)
          const err = error as Error;
          throw new Error(`Error creating log window: ${err.message}`);
        }

        try {
          log.log("App is ready! Creating Main Window.")
          this.mainWindow = await this.createMainWindow();
          log.log("Main Window created!")
        } catch (error) {
          log.error("Error creating main window: " + error)
          const err = error as Error;
          throw new Error(`Error creating main window: ${err.message}`);
        }

        try {
          log.log("Windows Created! Initializing communicator.")
          GAB_Communicator.init({
            mainWindow: this.mainWindow,
            logWindow: this.logWindow
          });
        } catch (error) {
          log.error("Error initializing communicator: " + error)
          const err = error as Error;
          throw new Error(`Error initializing communicator: ${err.message}`);
        }

        try {
          log.log("Communicator initialized! Initializing Events.")
          this.listenBotEvents(this.logWindow);
          this.listenMainEvents(this.mainWindow);
          log.log("Listening Events!")
        } catch (error) {
          log.error("Error initializing events: " + error)
          const err = error as Error;
          throw new Error(`Error initializing events: ${err.message}`);
        }

        try {
          log.log("Syncing Stats DB.")
          await ClickStats.sync();
          log.log("Stats DB Syncronized!")
        } catch (error) {
          log.error("Error syncing stats DB: " + error)
          const err = error as Error;
          throw new Error(`Error syncing stats DB: ${err.message}`);
        }

        try {
          log.log("Sending Window Loaded Request.")
          for (let attempt = 0; attempt < 20; attempt++) {
            setTimeout(() => {
              if (this.mainWindow && !this.mainWindow.isDestroyed()) {
                this.mainWindow.webContents.send('WINDOW_LOADED');
              }
            }, attempt * 1000);
          }
          log.log("Window Loaded Request Sent!")
          if (process.env.GAB_AUTO_START === "1") {
            setTimeout(() => {
              this.logger.info("GAB_AUTO_START enabled: starting bot automatically.");
              this.botEventHandler?.("START").catch((err) => log.error(err));
            }, 6000);
          }
        } catch (error) {
          log.error("Error sending window loaded request: " + error)
          const err = error as Error;
          throw new Error(`Error sending window loaded request: ${err.message}`);
        }

        try {
          const stats = await ClickStats.findAll()
          this.comm.sendToBotMainWindow({
            type: "CLICK_STATS",
            payload: {
              clickStats: stats.map((stat) => stat.toJSON() as IClickStats)
            }
          })
        } catch (error) {
          log.error("Error sending click stats: " + error)
          const err = error as Error;
          throw new Error(`Error sending click stats: ${err.message}`);
        }

        try {
          this.comm.sendToBothWindows({
            type: "INIT_DATA",
            payload: {
              dataType: "BOT_VERSION",
              dataValue: app.getVersion(),
            }
          })
          this.comm.sendToBothWindows({
            type: "INIT_DATA",
            payload: {
              dataType: "DISK_SPACE",
              dataValue: await getDiskSpace(),
            }
          })
          this.comm.sendToBothWindows({
            type: "INIT_DATA",
            payload: {
              dataType: "DEVICE_ID",
              dataValue: await getDeviceId(),
            }
          })
        } catch (error) {
          log.error("Error sending init data: " + error)
          const err = error as Error;
          throw new Error(`Error sending init data: ${err.message}`);
        }

        try {
          this.listenUIEvents(this.mainWindow, this.logWindow);
        } catch (error) {
          log.error("Error listening UI events: " + error)
          const err = error as Error;
          throw new Error(`Error listening UI events: ${err.message}`);
        }

      }
      catch (error) {
        log.error(error);
        const err = error as Error;
        dialog.showErrorBox("Error During Initializing. You Should Not Use Bot Further In This Case.", err.message);
      }
    });

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    app.on('activate', async () => {
      if (this.logWindow === null) {
        log.log("App is activated! Creating Log Window.")
        this.logWindow = await this.createLogWindow();
        log.log("Log Window created! Setting Log Window as Communicator.")
        GAB_Communicator.setLogWindow(this.logWindow);
        log.log("Log Window set as Communicator! Initializing Log Window Events.")
        this.listenBotEvents(this.logWindow);
        log.log("Listening for events.")
      }
      if (this.mainWindow === null) {
        log.log("App is activated! Creating Main Window.")
        this.mainWindow = await this.createMainWindow();
        log.log("Main Window created! Setting Main Window as Communicator.")
        GAB_Communicator.setMainWindow(this.mainWindow);
        log.log("Main Window set as Communicator! Initializing Main Window Events.")
        this.listenMainEvents(this.mainWindow);
        log.log("Listening for events.")
      }
    });

  }

  createMainWindow(): Promise<BrowserWindow> {
    return new Promise((resolve, reject) => {

      try {
        console.log("Creating Main Window")
        const mainWindow = new BrowserWindow({
          width: 1220,
          height: 800,
          minWidth: 1080,
          minHeight: 720,
          title: "Google Ads Watch",
          frame: false,
          transparent: false,
          backgroundColor: "#f7f7f5",
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, '../preload/index.js'),
            sandbox: false
          },
        });

        mainWindow.setMenu(null)
        mainWindow.center()

        if (app.isPackaged) {
          // 'build/index.html'
          mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
        } else {
          mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'] as string);
        }

        if (!app.isPackaged) {
          mainWindow.webContents.openDevTools({ mode: "detach" });
        }

        mainWindow.on('closed', () => this.mainWindow = null);
        // this.listenSettingsEvents()
        mainWindow.on('ready-to-show', () => resolve(mainWindow))

      } catch (error) {
        reject(error);
      }
    })
  }

  createLogWindow(): Promise<BrowserWindow> {
    return new Promise((resolve, reject) => {

      try {
        console.log("Creating Log Window")
        const logWindow = new BrowserWindow({
          width: 1100,
          height: 760,
          minWidth: 900,
          minHeight: 600,
          title: "Google Ads Watch — Activity",
          frame: false,
          transparent: false,
          backgroundColor: "#f7f7f5",
          webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, '../preload/index.js'),
            sandbox: false
          },
        });

        logWindow.setMenu(null)
        logWindow.center()

        if (app.isPackaged) {
          // 'build/index.html'
          logWindow.loadFile(path.join(__dirname, '../renderer/index.html'), { hash: 'logs' });
        } else {
          logWindow.loadURL(`${process.env['ELECTRON_RENDERER_URL'] as string}/logs`);
        }

        logWindow.on('ready-to-show', () => {
          if (!app.isPackaged) {
            logWindow.webContents.openDevTools({ mode: "detach" });
          }
          resolve(logWindow)
        })
        logWindow.on('closed', () => this.logWindow = null);
        // this.listenBotEvents(this.logWindow);

      } catch (error) {
        reject(error);
      }

    })
  }

  listenMainEvents = (_: BrowserWindow) => {
    ipcMain.on("GET_SETTINGS", async (_, type: TSettingsType) => {
      console.log(`GET_SETTINGS: ${type}`);
      const gabSetting = await settings.get(type);
      console.log(gabSetting)
      this.mainWindow?.webContents.send("GET_SETTINGS", { type, gabSetting });
    });

    ipcMain.on("SAVE_SETTINGS", async (_, { name, data }) => {
      console.log("SAVE_SETTINGS REQUEST", name, data);
      settings.set(name, data);
    });

    ipcMain.on("LICENSE", async (event, payload: any) => {
      const reply = (data: any) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send("LICENSE", { requestId: payload?.requestId, ...data });
        }
      };
      try {
        if (payload?.action === "VALIDATE") {
          const result = await validateLicenseKey(payload.licenseKey);
          reply({ action: "VALIDATE", ...result });
        } else if (payload?.action === "ACTIVATE") {
          const result = await activateLicenseMachine(payload.activationCode, payload.licenseId);
          reply({ action: "ACTIVATE", ...result });
        } else {
          reply({ error: "Unknown license action." });
        }
      } catch (error) {
        reply({ error: (error as Error).message || "License request failed." });
      }
    });

    ipcMain.on("RECORDINGS", async (event, payload: any) => {
      const reply = (data: any) => {
        if (!event.sender.isDestroyed()) {
          event.sender.send("RECORDINGS", { requestId: payload?.requestId, ...data });
        }
      };
      try {
        if (payload?.action === "LIST") {
          const campaignId = String(payload.campaignId || "").replace(/[^a-zA-Z0-9-]/g, "");
          const roundNo = Number(payload.roundNo);
          if (!campaignId || !Number.isFinite(roundNo)) {
            reply({ files: [] });
            return;
          }
          const dir = path.join(app.getPath('appData'), app.getName(), 'recordings', campaignId, `round-${roundNo}`);
          const files = fs.existsSync(dir)
            ? fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.webm')).sort()
            : [];
          reply({ files });
        } else {
          reply({ files: [] });
        }
      } catch (error) {
        reply({ files: [], error: (error as Error).message });
      }
    });

    ipcMain.on("MAIN", (_, event: TMainServerEvents) => {
      switch (event.type) {

        case "LICENSE_VALIDATED":
          const lisKey = event.payload.licenseKey;
          // autoUpdater.addAuthHeader(`License ${lisKey}`);
          // autoUpdater.checkForUpdatesAndNotify();
          // this.logger.info("Update System Initialized!");

          this.logger.warn(`
          License Key: ${lisKey}
          Platform: ${process.platform}
          Arch: ${process.arch}
          Version: ${app.getVersion()}
          `)

          // autoUpdater.on("checking-for-update", () => {
          //   this.logger.warn(`Checking for update...`);
          // });
          // autoUpdater.on("update-not-available", () => {
          //   this.logger.warn("Update not available!");
          // });
          // autoUpdater.on('update-available', () => {
          //   this.logger.warn("Update available!");
          // });
          // autoUpdater.on('update-downloaded', () => {
          //   this.logger.warn("Update downloaded!");
          //   autoUpdater.quitAndInstall();
          // });

          // autoUpdater.on("error", (error) => {
          //   this.logger.error("Update error!", error);
          // });

          // autoUpdater.on("download-progress", (progress) => {
          //   this.logger.warn("Download progress...", progress);
          // });

          // autoUpdater.on("login", (authInfo, callback) => {
          //   this.logger.warn("Login...", authInfo);
          // })
          break;

      }
    });
  }

  private botEventHandler: ((name: TBotServerEvents) => Promise<void>) | null = null;

  listenBotEvents(_: BrowserWindow) {

    const gab = new GoogleAdwordBot()

    const handleBotEvent = async (name: TBotServerEvents) => {

      // this.logger.info("BOT REQUEST: ", name);

      //  try {

      switch (name) {

        case "START":

          if (this.b.browser !== null) {
            this.logger.info("Browser already running!");
            return;
          }

          if (app.isPackaged) {
            const licenseState = getLicenseState();
            if (!licenseState.key || !isLicenseValid()) {
              this.logger.error("License is not validated. Please validate your license before starting the bot.");
              this.comm.sendToBothWindows({
                type: "CONDITION",
                payload: "IDLE"
              });
              return;
            }
            const validation = await validateLicenseKey(licenseState.key);
            if (!validation.valid || !isLicenseValid()) {
              const reason = validation.error || validation.response?.meta?.detail || validation.response?.meta?.code || "License is no longer valid.";
              this.logger.error(`License validation failed: ${reason}`);
              this.comm.sendToBothWindows({
                type: "LICENSE_STATUS",
                payload: { valid: false, message: reason, response: validation.response }
              });
              this.comm.sendToBothWindows({
                type: "CONDITION",
                payload: "IDLE"
              });
              return;
            }
          }

          this.logger.info("Starting Bot...");
          gab.isStopped = false;
          this.comm.sendToBothWindows({
            type: "CONDITION",
            payload: "STARTING"
          });
          let config: null | IConfig = null;
          try {
            config = await gab.getConfigs();
          }
          catch (error) {
            const err = error as Error;
            this.logger.error(err.message);
            if (/proxy/i.test(err.message)) {
              dialog.showErrorBox("Proxy Problem", err.message);
            }
          }
          if (config && !gab.isStopped) {
            try {
              await gab.runBot({ config }, this.b);
            } catch (error) {
              const err = error as Error;
              this.logger.error(err.message);
              if (/proxy/i.test(err.message)) {
                dialog.showErrorBox("Proxy Problem", err.message);
              }
            }
          }
          this.b.browser = null;
          this.comm.sendToBothWindows({
            type: "CONDITION",
            payload: "IDLE"
          });

          break;

        case "STOP":

          this.logger.warn("Stopping Bot...");
          gab.isStopped = true;
          await stopCamoufoxRunner();
          if (this.b.browser === null) {
            this.logger.warn("Bot stopped.");
            this.comm.sendToBothWindows({
              type: "CONDITION",
              payload: "IDLE"
            });
            return;
          }

          if (this.b.browser.process()?.killed) {
            this.logger.info("Bot is already killed so can't stop it.");
            return;
          }

          await this.b.browser.close();
          this.b.browser = null;
          this.comm.sendToBothWindows({
            type: "CONDITION",
            payload: "IDLE"
          });

          break;

        case "CLEAR_DB":
          try {
            this.logger.info("Clearing DB...");
            await ClickStats.destroy({ where: {} });
            this.logger.info("DB cleared.");
          } catch (err) {
            const error = err as Error;
            this.logger.error(error.message);
          }
          break;

        default:
          break;

      }

    };

    this.botEventHandler = handleBotEvent;
    ipcMain.on("BOT", async (_, name: TBotServerEvents) => {
      await handleBotEvent(name);
    });

    if (app.isPackaged) {
      const stopForInvalidLicense = async (reason: string) => {
        this.logger.warn(`License check failed: ${reason}. Stopping the bot and locking the app.`);
        gab.isStopped = true;
        await stopCamoufoxRunner();
        if (this.b.browser) {
          try { await this.b.browser.close(); } catch { /* ignore */ }
          this.b.browser = null;
        }
        this.comm.sendToBothWindows({ type: "CONDITION", payload: "IDLE" });
        this.comm.sendToBothWindows({
          type: "LICENSE_STATUS",
          payload: { valid: false, message: reason }
        });
      };

      const runLicenseCheck = async () => {
        const state = getLicenseState();
        if (!state.key || !isLicenseValid()) return;
        const result = await validateLicenseKey(state.key);
        if (isLicenseValid()) return;
        const reason = result.error || result.response?.meta?.detail || result.response?.meta?.code || "License is no longer valid.";
        await stopForInvalidLicense(reason);
      };

      const envInterval = Number(process.env.GAB_LICENSE_CHECK_MS);
      const checkIntervalMs = Number.isFinite(envInterval) && envInterval >= 10000
        ? Math.min(300000, envInterval)
        : 300000;
      const licenseMonitor = setInterval(runLicenseCheck, checkIntervalMs);
      app.once('before-quit', () => clearInterval(licenseMonitor));
    }
  }

  listenUIEvents = (mainWindow: BrowserWindow, logWindow: BrowserWindow) => {
    ipcMain.on("UI", (_, event: TUIServerEvents) => {

      switch (event.window) {

        case "MAIN_WINDOW":
          switch (event.action) {
            case "MINIMIZE":
              mainWindow.minimize();
              break;
            case "MAXIMIZE":
              if (mainWindow.isMaximized())
                mainWindow.unmaximize();
              else
                mainWindow.maximize();
              break;
            case "CLOSE":
              mainWindow.close();
              break;
          } break;

        case "LOG_WINDOW":
          switch (event.action) {
            case "MINIMIZE":
              logWindow.minimize();
              break;
            case "MAXIMIZE":
              if (logWindow.isMaximized())
                logWindow.unmaximize();
              else
                logWindow.maximize();
              break;
            case "CLOSE":
              logWindow.close();
              break;
          } break;

      }

    });

  }

}

new MainApp();
