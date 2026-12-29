import React, { useContext } from 'react'
import { TMainServerEvents } from './types';


interface IMain {
    sendMainDataToServer: (event: TMainServerEvents) => void
}

const MainContext = React.createContext<IMain>({} as IMain);

const localApi = window.localApi;

const MainProvider = ({ children }: any) => {


    const sendMainDataToServer = (event: TMainServerEvents) => {
        localApi.send("MAIN", event);
    }

    const Main: IMain = {
        sendMainDataToServer
    }

    return (
        <MainContext.Provider
            value={Main}>
            {children}
        </MainContext.Provider>
    )
};

const useMain = () => useContext(MainContext)

export { MainProvider, useMain }
