import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import { TChannels } from '../main/types/types';

// Custom APIs for renderer
const api = {}
const validChannels: TChannels[] = ["MAIN", "GET_SETTINGS", "SAVE_SETTINGS", "BOT", "WINDOW_LOADED", "UI", "LICENSE", "RECORDINGS"];
// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld(
      "localApi", {
  
      send: (channel: TChannels, data: any) => {
          if (validChannels.includes(channel)) {
              ipcRenderer.send(channel, data);
          } else console.log(`Invalid channel Send Request: ${channel}`);
      },
  
      on: (channel: TChannels, func: Function) => {
          if (validChannels.includes(channel)) {
              ipcRenderer.on(channel, (_, ...args) => func(...args));
          } else console.log(`Invalid channel Recieve Request: ${channel}`);
      },
  
      once: (channel: TChannels, func: Function) => {
          if (validChannels.includes(channel)) {
              ipcRenderer.once(channel, (_, ...args) => func(...args));
          } else console.log(`Invalid channel Recieve Request: ${channel}`);
      },
  
      off: (channel: TChannels, func: Function) => {
          if (validChannels.includes(channel)) {
              ipcRenderer.off(channel, (_, ...args) => func(...args));
          } else console.log(`Invalid channel Recieve Request: ${channel}`);
      }
  }
  );
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
