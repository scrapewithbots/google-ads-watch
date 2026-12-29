import React, { useContext, useState } from 'react'
import { useCycle } from "framer-motion";
import { TChannels, TUIServerEvents } from './types';

export type IMenu = "Dashboard" | "Settings" | "Proxies" | "Analytics"

declare global {
    interface Window {
        localApi: {
            send: (channel: TChannels, data: any) => void;
            on: (channel: TChannels, func: Function) => void;
            once: (channel: TChannels, func: Function) => void;
            off: (channel: TChannels, func: Function) => void;
        };
    }
}

interface IUI {
    currentMenu: IMenu
    setCurrentMenu: React.Dispatch<React.SetStateAction<IMenu>>,
    isSidebarOpen: boolean,
    sidebarToggle: any,
    sendUIDataToServer: (event: TUIServerEvents) => void
}

const UiContext = React.createContext<IUI>({} as IUI);

const localApi = window.localApi;

const UiProvider = ({ children }: any) => {

    const [currentMenu, setCurrentMenu] = useState<IMenu>("Dashboard")
    const [isSidebarOpen, sidebarToggle] = useCycle(false, true);

    const sendUIDataToServer = (event: TUIServerEvents) => {
        localApi.send("UI", event);
    }

    const Ui: IUI = {
        currentMenu,
        setCurrentMenu,
        isSidebarOpen,
        sidebarToggle,
        sendUIDataToServer
    }

    return (
        <UiContext.Provider
            value={Ui}>
            {children}
        </UiContext.Provider>
    )
};

const useUi = () => useContext(UiContext)

export { UiProvider, useUi }
