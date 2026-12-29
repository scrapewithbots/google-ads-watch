import log from 'electron-log';

import { GAB_Communicator } from './../communicator/communicator';

export class GAB_Logger {

    private static logger: GAB_Logger;
    private readonly log;
    private readonly comm = GAB_Communicator.getInstance();

    private constructor() {
        this.log = log;
    }

    static getInstance() {
        if (!this.logger) {
            this.logger = new GAB_Logger();
        }
        return this.logger;
    }

    info(message: string, ...params: any[]) {
        this.validateCommunicator();
        this.log.info(message, ...params);
        this.comm.sendToBotLogWindow({ type: "LOG", payload: { level: "info", message, params } });
    }

    warn(message: string, ...params: any[]) {
        this.validateCommunicator();
        this.log.warn(message, ...params);
        this.comm.sendToBotLogWindow({ type: "LOG", payload: { level: "warn", message, params } });
    }

    error(message: string, ...params: any[]) {
        this.validateCommunicator();
        this.log.error(message, ...params);
        this.comm.sendToBotLogWindow({ type: "LOG", payload: { level: "error", message, params } });
    }

    debug(message: string, ...params: any[]) {
        this.validateCommunicator();
        this.log.debug(message, ...params);
        this.comm.sendToBotLogWindow({ type: "LOG", payload: { level: "debug", message, params } });
    }

    silly(message: string, ...params: any[]) {
        this.validateCommunicator();
        this.log.silly(message, ...params);
        this.comm.sendToBotLogWindow({ type: "LOG", payload: { level: "silly", message, params } });
    }

    table(...params: any[]) {
        this.validateCommunicator();
        this.log.info(...params);
        this.comm.sendToBotLogWindow({ type: "LOG", payload: { level: "table", message: "", params } });
    }

    success(message: string, ...params: any[]) {
        this.validateCommunicator();
        this.log.info(message, ...params);
        this.comm.sendToBotLogWindow({
            type: "LOG",
            payload: {
                level: "info",
                message,
                params: [
                    ...params,
                    "color:white;font-family:system-ui;font-size:1rem;-webkit-text-stroke: 1px black;font-weight:bold",
                    "color:lightgreen;font-family:system-ui;font-size:1rem;-webkit-text-stroke: 1px black;font-weight:bold"
                ]
            }
        });
    }

    failed(message: string, ...params: any[]) {
        this.validateCommunicator();
        this.log.info(message, ...params);
        this.comm.sendToBotLogWindow({
            type: "LOG",
            payload: {
                level: "info",
                message,
                params: [
                    ...params,
                    "color:white;font-family:system-ui;font-size:1rem;-webkit-text-stroke: 1px black;font-weight:bold",
                    "color:red;font-family:system-ui;font-size:1rem;-webkit-text-stroke: 1px black;font-weight:bold"
                ]
            }
        });
    }

    private validateCommunicator() {
        if (!this.comm) {
            throw new Error("Communicator is not initialized!");
        }
    }

}