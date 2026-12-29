
import { useState, useEffect, useRef } from 'react';
import { Hook, Console, Unhook } from 'console-feed'
import { Message } from 'console-feed/lib/definitions/Console';
import { motion } from 'framer-motion';
import MinimizeIcon from '@material-ui/icons/Minimize';
import CheckBoxOutlineBlankIcon from '@material-ui/icons/CheckBoxOutlineBlank';
import CancelIcon from '@material-ui/icons/Cancel';
import { Button } from '@mui/material';

import './Logs.scss';
import { useBot } from '../Contexts/BotContext';
import { useUi } from '../Contexts/UiContext';

const LogsScreen = () => {

    const logContainerRef = useRef<Console>(null);
    const [isBottom, setIsBottom] = useState(true);
    const [maxLogs, setMaxLogs] = useState(30);
    const { waitingTime, condition, appVersion, diskSpace, statData } = useBot();
    const { sendUIDataToServer } = useUi();

    const [logs, setLogs] = useState<Array<Message>>([{
        method: "log",
        data: [`Version ${appVersion}, logs Module Loaded. Happy Clicking!`],
    }])

    function getNumberStringWithWidth(num: Number, width: number) {
        const str = num.toString();
        if (width > str.length) return "0".repeat(width - str.length) + str;
        return str.substr(0, width);
    }

    function getTimestamp() {
        const date = new Date();
        const h = getNumberStringWithWidth(date.getHours(), 2);
        const min = getNumberStringWithWidth(date.getMinutes(), 2);
        const sec = getNumberStringWithWidth(date.getSeconds(), 2);
        // const ms = getNumberStringWithWidth(date.getMilliseconds(), 3);
        return `[${h}:${min}:${sec}]`
    }

    function convertHMS(value: string) {
        const sec = parseInt(value, 10); // convert value to number if it's string
        let hours: any = Math.floor(sec / 3600); // get hours
        let minutes: any = Math.floor((sec - (hours * 3600)) / 60); // get minutes
        let seconds: any = sec - (hours * 3600) - (minutes * 60); //  get seconds
        // add 0 if value < 10; Example: 2 => 02
        if (hours < 10) { hours = "0" + hours; }
        if (minutes < 10) { minutes = "0" + minutes; }
        if (seconds < 10) { seconds = "0" + seconds; }
        return hours + ':' + minutes + ':' + seconds; // Return is HH : MM : SS
    }

    useEffect(() => {

        const logsBox = document.querySelector("[data-method='log'");

        Hook(
            window.console,
            (log) => {
                log.timestamp = getTimestamp();
                setLogs((currLogs) => {
                    if (currLogs.length >= maxLogs) {
                        return [...currLogs.slice(1), log];
                    }
                    return [...currLogs, log];
                })
                if (logsBox) {
                    if (logsBox.parentElement) {
                        const { parentElement } = logsBox;
                        if (isBottom === true) {
                            parentElement.scrollTop = parentElement.scrollHeight;
                            //console.log("Bottom Scrolling")
                        }
                    }
                }
                //alert(isBottom)
            },
            false
        )
        return () => {
            Unhook(window.console as any)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isBottom, maxLogs]);

    useEffect(() => {

        const logsBox = document.querySelector("[data-method='log'");

        if (logsBox) {
            if (logsBox.parentElement) {
                const { parentElement } = logsBox;
                parentElement.classList.add("logs-box");
                parentElement.onscroll = () => {
                    if (parentElement.scrollTop + parentElement.offsetHeight === parentElement.scrollHeight) {
                        setIsBottom(true);
                        // console.log("Reached Bottom")
                    } else {
                        // alert("isBottom: "+ isBottom)
                        setIsBottom(false);
                    }
                }

            }
        } else console.warn("Logs box not found.");

        // const interval = setInterval(() => {
        //     //random string
        //     //random num between 0 and 4
        //     const randomNum = Math.floor(Math.random() * 5);
        //     const randomString = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)

        //     if (randomNum === 0)
        //         window.console.log(randomString);
        //     else if (randomNum === 1)
        //         window.console.info(randomString);
        //     else if (randomNum === 2)
        //         window.console.warn(randomString);
        //     else if (randomNum === 3)
        //         window.console.error(randomString);
        //     else if (randomNum === 4)
        //         window.console.debug(randomString);

        // }, 2000);

        return () => {
            //  clearInterval(interval)
        }
    }, [])

    useEffect(() => {
        if (maxLogs > 500) {
            setMaxLogs(500);
        }
        if (maxLogs < 10) {
            setMaxLogs(10);
        }
    }, [maxLogs])

    const bytesToMB = (bytes: number) => {
        return (bytes / 1024 / 1024).toFixed(2);
    }

    return <div className="logs-module">

        <div className="Titlebar">

            <div className="waiting-time">
                Waiting Time: <span>{waitingTime}</span>
            </div>

            <div className="waiting-time">
                Status: <span>{condition}</span>
            </div>

            <div className="waiting-time">
                Campaign ID: <span>{statData.campaignId}</span>
            </div>

            <div className="title">
                {isBottom ? "Logs (Live)" : "Logs (Old)"}
            </div>

            <div className="title-actions">

                <motion.div
                    onClick={() => sendUIDataToServer({ window: "LOG_WINDOW", action: "MINIMIZE" })}
                    whileHover={{ rotate: "360deg" }}
                    transition={{ duration: 0.5 }}
                    className="title-action">
                    <MinimizeIcon />
                </motion.div>

                <motion.div
                    onClick={() => sendUIDataToServer({ window: "LOG_WINDOW", action: "MAXIMIZE" })}
                    whileHover={{ rotate: "360deg" }}
                    transition={{ duration: 0.5 }}
                    className="title-action">
                    <CheckBoxOutlineBlankIcon />
                </motion.div>

                <motion.div
                    onClick={() => sendUIDataToServer({ window: "LOG_WINDOW", action: "CLOSE" })}
                    whileHover={{ rotate: "360deg", color: "#FF0000" }}
                    transition={{ duration: 0.5 }}
                    className="title-action">
                    <CancelIcon />
                </motion.div>

            </div>

        </div>

        <Console logs={logs as any} variant="dark" styles={{
            overflowY: "scroll",
        }} ref={logContainerRef} />

        <div className="footer">
            <div className="app-version">
                <label>App Version</label> <span className="highlight">{appVersion ? appVersion : "N/A"}</span>
            </div>
            <div className="disk-space">
                <label>Disk Space Left</label> <span className="highlight">{diskSpace.diskPath} {diskSpace.free ? bytesToMB(diskSpace.free) + " MB" : "Calculating..."} </span>
            </div>
            <div className="running-time">
                <label>Running Time</label> <span className="highlight">{convertHMS(statData.botRunningTimeInSeconds)}</span>
            </div>
            <div className="rounds-processed">
                <label>Rounds Processed</label> <span className="highlight">
                    {statData.roundNo === "N/A" ? "Not Active" : (`${statData.roundNo}/${statData.totalRounds}`)}</span>
            </div>
            <div className="max-logs">
                <label>Max Logs</label>
                <span className="highlight">
                    <input type="number" value={maxLogs} max="500" min="10" onChange={(e) => setMaxLogs(parseInt(e.target.value))} />
                </span>
            </div>
            <div className="clear-logs">
                <Button color="error" variant="contained" onClick={
                    () => setLogs([
                        {
                            method: "warn",
                            data: ["Logs Cleared"],
                        }
                    ])}
                    disabled={
                        logs.length === 1
                    }>
                    Clear Logs
                </Button>
            </div>
        </div>

    </div>
}

export default LogsScreen;