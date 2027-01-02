import { DiskSpace } from 'check-disk-space';
import React, { useContext, useState, useEffect, useMemo } from 'react'
import { TCondition, TBotClientEvents, TBotServerEvents, IClickStats } from "./types";
import { useSettings } from "../SettingsContext";

interface IBot {
    condition: TCondition;
    setConditon: React.Dispatch<React.SetStateAction<TCondition>>,
    sendBotDataToServer: (event: TBotServerEvents) => void;
    waitingTime: number | string;
    statData: IStatData;
    setStatData: React.Dispatch<React.SetStateAction<IStatData>>;
    clickStatsRows: Array<IClickStats>;
    appVersion: string | number;
    setClickStatsRows: React.Dispatch<React.SetStateAction<Array<IClickStats>>>;
    diskSpace: DiskSpace;
    scheduleTime: Date | null;
    setScheduleTime: React.Dispatch<React.SetStateAction<Date | null>>;
    scheduleTimeLeft: number | string;
    machineID: string;
}

interface IStatData {
    campaignId: string;
    botRunningTimeInSeconds: string;
    proxy: string;
    roundNo: string,
    keyword: string,
    userAgent: string,
    screenResolution: string,
    totalRounds: string
}

const BotContext = React.createContext<IBot>({} as IBot);

const BotProvider = ({ children }: any) => {

    const [condition, setConditon] = useState<TCondition>("IDLE");
    const [waitingTime, setWaitingTime] = useState<number | string>(0);
    const [statData, setStatData] = useState<IStatData>({} as IStatData);
    const [clickStatsRows, setClickStatsRows] = useState<Array<IClickStats>>([]);
    const [appVersion, setAppVersion] = useState<string | number>("");
    const [diskSpace, setDiskSpace] = useState<DiskSpace>({} as DiskSpace);
    const [scheduleTime, setScheduleTime] = useState<Date | null>(null);
    const [scheduleTimeLeft, setScheduleTimeLeft] = useState<number | string>(0);
    const [machineID, setMachineID] = useState<string>("");

    const localApi = window.localApi;
    const { setLicenseActivated } = useSettings();

    const sendBotDataToServer = (event: TBotServerEvents) => {
        localApi.send("BOT", event);
    }

    useEffect(() => {
        let interval: any;
        if (condition === "RUNNING") {
            interval = setInterval(() => {
                setStatData(statData => ({
                    ...statData,
                    botRunningTimeInSeconds: (parseInt(statData.botRunningTimeInSeconds) + 1).toString()
                }))
            }, 1000);
        }
        return () => {
            clearInterval(interval);
        }
        // eslint-disable-next-line
    }, [condition])

    useMemo(() => {
        if (condition === "IDLE") {
            setStatData({
                campaignId: "N/A",
                botRunningTimeInSeconds: "0",
                proxy: 'N/A',
                roundNo: 'N/A',
                keyword: 'N/A',
                userAgent: 'N/A',
                screenResolution: 'N/A',
                totalRounds: "N/A",
            } as IStatData);
        }
    }, [condition]);

    useEffect(() => {
        localApi.on("BOT", (event: TBotClientEvents) => {
            //console.log(`BOT EVENT:`, event);
            switch (event.type) {
                case "CONDITION":
                    setConditon(event.payload);
                    break;

                case "LOG":
                    switch (event.payload.level) {
                        case "info":
                            console.info(event.payload.message, ...event.payload.params);
                            break;
                        case "error":
                            console.error(event.payload.message, ...event.payload.params);
                            break;
                        case "warn":
                            console.warn(event.payload.message, ...event.payload.params);
                            break;
                        case "debug":
                            console.debug(event.payload.message, ...event.payload.params);
                            break;
                        case "table":
                            console.table(...event.payload.params);
                            break;
                        default:
                            console.log(event.payload.message, ...event.payload.params);
                            break;
                    }
                    break;

                case "WAITING":
                    setWaitingTime(event.payload.seconds);
                    break;

                case "STATISTICS":
                    switch (event.payload.statType) {
                        case "CAMPAIGN_ID":
                            setStatData(statData => ({
                                ...statData,
                                campaignId: event.payload.statValue,
                            }));
                            break;
                        case "BOT_RUNNING_TIME":
                            setStatData(statData => ({
                                ...statData,
                                botRunningTimeInSeconds: event.payload.statValue,
                            }));
                            break;
                        case "PROXY":
                            setStatData(statData => ({
                                ...statData,
                                proxy: event.payload.statValue,
                            }));
                            break;
                        case "ROUND_NO":
                            setStatData(statData => ({
                                ...statData,
                                roundNo: event.payload.statValue,
                            }));
                            break;
                        case "KEYWORD":
                            setStatData(statData => ({
                                ...statData,
                                keyword: event.payload.statValue,
                            }));
                            break;
                        case "USER_AGENT":
                            setStatData(statData => ({
                                ...statData,
                                userAgent: event.payload.statValue,
                            }));
                            break;
                        case "SCREEN_RESOLUTION":
                            setStatData(statData => ({
                                ...statData,
                                screenResolution: event.payload.statValue,
                            }));
                            break;
                        case "TOTAL_ROUNDS":
                            setStatData(statData => ({
                                ...statData,
                                totalRounds: event.payload.statValue,
                            }));
                            break;
                    }
                    break;

                case "LICENSE_STATUS":
                    if (event.payload.valid) {
                        setLicenseActivated(true);
                    } else {
                        setLicenseActivated(false);
                        setConditon("IDLE");
                    }
                    break;

                case "CLICK_STATS":
                    setClickStatsRows(clickStatsRows => [...clickStatsRows, ...event.payload.clickStats]);
                    break;

                case "INIT_DATA":
                    if (event.payload.dataType === "BOT_VERSION") {
                        setAppVersion(event.payload.dataValue);
                    }
                    if (event.payload.dataType === "DISK_SPACE") {
                        setDiskSpace(event.payload.dataValue);
                    } 
                    if (event.payload.dataType === "DEVICE_ID") {
                        setMachineID(event.payload.dataValue);
                    }
                    break;
            }
        });

        //eslint-disable-next-line
    }, []);

    useEffect(() => {
        let interval: any;
        if (condition === "SCHEDULED") {
            interval = setInterval(() => {
                if (scheduleTime) {
                    const timeLeft = Math.floor((scheduleTime.getTime() - Date.now()) / 1000);
                    if (timeLeft > 0) {
                        setScheduleTimeLeft(timeLeft);
                    } else {
                        sendBotDataToServer("START");
                        setScheduleTimeLeft(0);
                        setScheduleTime(null);
                    }
                }
            }, 1000);
        }
        return () => {
            setScheduleTimeLeft(0);
            clearInterval(interval);
        }
        // eslint-disable-next-line
    }, [condition])

    const Bot: IBot = {
        condition,
        setConditon,
        waitingTime,
        sendBotDataToServer,
        statData,
        setStatData,
        clickStatsRows,
        appVersion,
        setClickStatsRows,
        diskSpace,
        scheduleTime,
        setScheduleTime,
        scheduleTimeLeft,
        machineID,
    }

    return (
        <BotContext.Provider
            value={Bot}>
            {children}
        </BotContext.Provider>
    )
};

const useBot = () => useContext(BotContext)

export { BotProvider, useBot }
