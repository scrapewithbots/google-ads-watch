import React, { useContext, useState, useEffect } from 'react'
import { IBotSettings, TProxyRow } from './types'

interface ISettings {
    proxyRows: TProxyRow[]
    setProxyRows: React.Dispatch<React.SetStateAction<TProxyRow[]>>,
    desktopUARows: any[],
    setDesktopUARows: React.Dispatch<React.SetStateAction<any[]>>,
    mobileUARows: any[],
    setMobileUARows: React.Dispatch<React.SetStateAction<any[]>>,
    screenResolutionRows: any[],
    setScreenResolutionRows: React.Dispatch<React.SetStateAction<any[]>>,
    websiteRows: any[],
    setWebsiteRows: React.Dispatch<React.SetStateAction<any[]>>,
    keywordRows: any[],
    setKeywordRows: React.Dispatch<React.SetStateAction<any[]>>,
    botSettings: IBotSettings,
    setBotSettings: React.Dispatch<React.SetStateAction<IBotSettings>>,
    settingsLoaded: boolean,
    settingsLoadedProgress: number,
    setSettingsLoadedProgress: React.Dispatch<React.SetStateAction<number>>,
    licenseActivated: boolean,
    setLicenseActivated: React.Dispatch<React.SetStateAction<boolean>>,
    licenseDetails: { licenseKey: string },
    setLicenseDetails: React.Dispatch<React.SetStateAction<{ licenseKey: string }>>,
}

const SettingsContext = React.createContext<ISettings>({} as ISettings);

const SettingsProvider = ({ children }: any) => {

    const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

    const [proxyRows, setProxyRows] = useState<TProxyRow[]>([]);
    const [desktopUARows, setDesktopUARows] = useState<any[]>([]);
    const [mobileUARows, setMobileUARows] = useState<any[]>([]);
    const [screenResolutionRows, setScreenResolutionRows] = useState<any[]>([]);
    const [websiteRows, setWebsiteRows] = useState<any[]>([])
    const [keywordRows, setKeywordRows] = useState<any[]>([])
    const [botSettings, setBotSettings] = React.useState<IBotSettings>({} as IBotSettings);
    const [settingsLoaded, setSettingsLoaded] = useState<boolean>(false);
    const [settingsLoadedProgress, setSettingsLoadedProgress] = useState<number>(0);
    const [licenseActivated, setLicenseActivated] = useState<boolean>(false);
    const [licenseDetails, setLicenseDetails] = useState({ licenseKey: "" })

    const localApi = window.localApi;

    const Settings: ISettings = {
        proxyRows,
        setProxyRows,
        desktopUARows,
        setDesktopUARows,
        mobileUARows,
        setMobileUARows,
        screenResolutionRows,
        setScreenResolutionRows,
        websiteRows,
        setWebsiteRows,
        keywordRows,
        setKeywordRows,
        botSettings,
        setBotSettings,
        settingsLoaded,
        settingsLoadedProgress,
        setSettingsLoadedProgress,
        licenseActivated,
        setLicenseActivated,
        licenseDetails,
        setLicenseDetails,
    }

    const getSetting = (settingType: string) => {
        return new Promise((resolve, reject) => {
            localApi.once("GET_SETTINGS", ({ type, gabSetting }: any) => {
                console.log({ type, gabSetting });
                switch (type) {
                    case "PROXIES":
                        console.log(`Recieved Proxy Settings`, gabSetting);
                        resolve(gabSetting);
                        break;
                    case "DESKTOP_UA":
                        console.log(`Recieved Desktop UA Settings`, gabSetting);
                        resolve(gabSetting);
                        break;

                    case "MOBILE_UA":
                        console.log(`Recieved Mobile UA Settings`, gabSetting);
                        resolve(gabSetting);
                        break;

                    case "SCREEN_RESOLUTION":
                        console.log(`Recieved Screen Resolution Settings`, gabSetting);
                        resolve(gabSetting);
                        break;

                    case "WEBSITES":
                        console.log(`Recieved Websites Settings`, gabSetting);
                        resolve(gabSetting);
                        break;

                    case "KEYWORDS":
                        console.log(`Recieved Keywords Settings`, gabSetting);
                        resolve(gabSetting);
                        break;

                    case "BOT_SETTINGS":
                        console.log(`Recieved Bot Settings`, gabSetting);
                        resolve(gabSetting);
                        break;

                    case "LICENSE_DETAILS":
                        console.log(`Recieved License Details`, gabSetting);
                        resolve(gabSetting);
                        break;
                }
            });
            localApi.send("GET_SETTINGS", settingType);
            console.log(`Sending GET_SETTINGS request for ${settingType}`);
        })
    }

    useEffect(() => {
        localApi.once("WINDOW_LOADED", () => {
            console.log("Window Loaded Request Recieved.");
            settingsInitialized();
        })

        return () => {
            localApi.off("WINDOW_LOADED", () => {
                console.log("Window Loaded Request Off.");
            });
        }
        //eslint-disable-next-line
    }, [])

    const settingsInitialized = async () => {
        console.log("Initializing Settings");

        const licenseDetails = await getSetting("LICENSE_DETAILS");
        setLicenseDetails((licenseDetails ? licenseDetails : { email: "", licenseKey: "" }) as any);
        await delay(1000);
        setSettingsLoadedProgress(5);

        const proxyRows = await getSetting("PROXIES");
        setProxyRows((proxyRows ? proxyRows : []) as any[])
        await delay(3000);
        setSettingsLoadedProgress(10);

        const desktopUARows = await getSetting("DESKTOP_UA");
        setDesktopUARows((desktopUARows ? desktopUARows : []) as any);
        await delay(1000);
        setSettingsLoadedProgress(20);

        const mobileUARows = await getSetting("MOBILE_UA");
        setMobileUARows((mobileUARows ? mobileUARows : []) as any);
        await delay(1000);
        setSettingsLoadedProgress(30);

        const screenResolutionRows = await getSetting("SCREEN_RESOLUTION");
        setScreenResolutionRows((screenResolutionRows ? screenResolutionRows : []) as any);
        await delay(1000);
        setSettingsLoadedProgress(50);

        const websiteRows = await getSetting("WEBSITES");
        setWebsiteRows((websiteRows ? websiteRows : []) as any);
        await delay(1000);
        setSettingsLoadedProgress(70);

        const keywordRows = await getSetting("KEYWORDS");
        setKeywordRows((keywordRows ? keywordRows : []) as any);
        await delay(1000);
        setSettingsLoadedProgress(80);

        const botSettings = await getSetting("BOT_SETTINGS");
        setBotSettings((botSettings ? botSettings : {}) as any);
        await delay(1000);
        setSettingsLoadedProgress(100);

        setSettingsLoaded(true);
        console.log("Settings Loaded");
        console.log("Done", { proxyRows, desktopUARows, mobileUARows, screenResolutionRows, websiteRows, keywordRows, botSettings });
    }

    useEffect(() => {

        if (!proxyRows.length) return;

        localApi.send("SAVE_SETTINGS", { name: "PROXIES", data: proxyRows });
        console.log("Proxies Saved", proxyRows)
        //eslint-disable-next-line
    }, [proxyRows])

    useEffect(() => {

        if (!desktopUARows.length) return;

        localApi.send("SAVE_SETTINGS", { name: "DESKTOP_UA", data: desktopUARows });
        console.log("Desktop UAs Saved", desktopUARows)
        //eslint-disable-next-line
    }, [desktopUARows])

    useEffect(() => {

        if (!mobileUARows.length) return;

        localApi.send("SAVE_SETTINGS", { name: "MOBILE_UA", data: mobileUARows });
        console.log("Mobile UAs Saved", mobileUARows)
        //eslint-disable-next-line
    }, [mobileUARows])

    useEffect(() => {

        if (!screenResolutionRows.length) return;

        localApi.send("SAVE_SETTINGS", { name: "SCREEN_RESOLUTION", data: screenResolutionRows });
        console.log("Screen Resolutions Saved", screenResolutionRows)
        //eslint-disable-next-line
    }, [screenResolutionRows])

    useEffect(() => {

        if (!websiteRows.length) return;

        localApi.send("SAVE_SETTINGS", { name: "WEBSITES", data: websiteRows });
        console.log("Websites Rows Saved", websiteRows)
        //eslint-disable-next-line
    }, [websiteRows])

    useEffect(() => {

        if (!keywordRows.length) return;

        localApi.send("SAVE_SETTINGS", { name: "KEYWORDS", data: keywordRows });
        console.log("Keywords Rows Saved", keywordRows)
        //eslint-disable-next-line
    }, [keywordRows])

    useEffect(() => {

        if (!Object.keys(botSettings).length) return;

        localApi.send("SAVE_SETTINGS", { name: "BOT_SETTINGS", data: botSettings });
        console.log("Bot Settings Saved", botSettings)
        //eslint-disable-next-line
    }, [botSettings])

    useEffect(() => {

        if (!licenseDetails.licenseKey) return;
        if (licenseDetails?.licenseKey === "") return;

        localApi.send("SAVE_SETTINGS", { name: "LICENSE_DETAILS", data: licenseDetails });
        console.log("License Details Saved", licenseDetails)
        //eslint-disable-next-line
    }, [licenseDetails])

    return (
        <SettingsContext.Provider
            value={Settings}>
            {children}
        </SettingsContext.Provider>
    )
};

const useSettings = () => useContext(SettingsContext)

export { SettingsProvider, useSettings }