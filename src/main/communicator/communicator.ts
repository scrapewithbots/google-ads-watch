import { BrowserWindow } from 'electron';
import { TBotClientEvents } from '../types/types';

export class GAB_Communicator {

    private static communicator: GAB_Communicator;
    private static mainWindow: BrowserWindow;
    private static logWindow: BrowserWindow;

    private constructor() { }

    static getInstance() {
        if (!this.communicator) {
            this.communicator = new GAB_Communicator();
        }
        return this.communicator;
    }

    static init({ logWindow, mainWindow }: { logWindow: BrowserWindow, mainWindow: BrowserWindow }) {
        this.logWindow = logWindow;
        this.mainWindow = mainWindow;
    }

    static setLogWindow(logWindow: BrowserWindow) {
        this.logWindow = logWindow;
    }

    static setMainWindow(mainWindow: BrowserWindow) {
        this.mainWindow = mainWindow;
    }

    sendToBotMainWindow = async (event: TBotClientEvents) => {
        if (!GAB_Communicator.mainWindow) {
            throw new Error("Main Window is not initialized!");
        }
        GAB_Communicator.mainWindow.webContents.send("BOT", event);
    }

    sendToBotLogWindow = async (event: TBotClientEvents) => {
        if (!GAB_Communicator.logWindow) {
            throw new Error("Log Window is not initialized!");
        }
        GAB_Communicator.logWindow.webContents.send("BOT", event);
    }

    sendToBothWindows = async (event: TBotClientEvents) => {
        if (!GAB_Communicator.mainWindow) {
            throw new Error("Main Window is not initialized!");
        }
        if (!GAB_Communicator.logWindow) {
            throw new Error("Log Window is not initialized!");
        }
        GAB_Communicator.mainWindow.webContents.send("BOT", event);
        GAB_Communicator.logWindow.webContents.send("BOT", event);
    }
}

