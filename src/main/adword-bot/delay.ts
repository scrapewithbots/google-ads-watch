import * as readline from "readline";
import { GAB_Communicator } from "../communicator/communicator";

export class Delay {

    comm = GAB_Communicator.getInstance();

    wait = (timeInSeconds: number) => {
        //console.log("Waiting For " + time)
        return new Promise((resolve) => {
            let seconds = timeInSeconds
            const timer = setInterval(async () => {
                readline.cursorTo(process.stdout, 0);
                process.stdout.write(`Waiting For ${seconds} Seconds.`);
                //console.log("Sending Waiting Time")
                this.comm.sendToBotLogWindow({ type: "WAITING", payload: { seconds: seconds } });
                readline.moveCursor(process.stdout, 0, 0);
                if (seconds <= 1) {
                    console.log(" Timed Up.")
                    resolve(clearInterval(timer))
                }
                else seconds--
            }, 1000);
            //setTimeout(resolve, time)
        });
    }

}