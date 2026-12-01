import { OutgoingCommands } from "./serial-queue.ts";
import { State, toChargeState, toStateMachineState } from "./serial-state.ts";

const logOutputDOM = document.getElementById("logs") as HTMLPreElement;
const currentStateDOM = document.getElementById("current-state") as HTMLSpanElement;
const chargeStateDOM = document.getElementById("charge-state") as HTMLSpanElement;
const batterySenseDOM = document.getElementById("battery-sense-reading") as HTMLSpanElement;
const batterySenseVoltageDOM = document.getElementById("battery-sense-reading-voltage") as HTMLSpanElement;
const statSenseReadingDOM = document.getElementById("stat-sense-reading") as HTMLSpanElement;
const statSenseVoltageDOM = document.getElementById("stat-sense-reading-voltage") as HTMLSpanElement;
const usbSenseReadingDOM = document.getElementById("usb-sense-reading") as HTMLSpanElement;
const usbSenseReadingVoltageDOM = document.getElementById("usb-sense-reading-voltage") as HTMLSpanElement;

function log(message: string) {
    logOutputDOM.textContent += `${message}\n`;
}

function postLog() {
    if (logOutputDOM.scrollHeight > logOutputDOM.clientHeight) {
        logOutputDOM.scrollTop = logOutputDOM.scrollHeight - logOutputDOM.clientHeight;
    }

    if (logOutputDOM.textContent.length > 10000) {
        logOutputDOM.textContent = logOutputDOM.textContent.slice(-5000);
    }
}

export function onReceive(line: string) {
    log(line);

    const expectedCommands = Object.keys(OutgoingCommands);
    for (const command of expectedCommands) {
        if (line.startsWith(command)) {
            const message = `Received response for command ${command}: ${line}`;
            log(message);
            console.log(message);
            delete OutgoingCommands[command];
            break;
        }
    }

    postLog();

    const command = line.split(" ");
    switch (command[0]) {
        case "xa":
            State.miniHakkeroState.currentState = toStateMachineState(command[1]);
            State.miniHakkeroState.chargeState = toChargeState(command[2]);
            State.miniHakkeroState.batterySenseReading = parseInt(command[3]);
            State.miniHakkeroState.statSenseReading = parseInt(command[4]);
            State.miniHakkeroState.usbSenseReading = parseInt(command[5]);
            break;
        case "xb":
            State.buttonStates[parseInt(command[1])] = {
                state: command[1] === "1",
                isTouchButton: command[2] === "1",
                touchReading: parseInt(command[3]),
                touchBaseline: parseInt(command[4]),
                touchPressThreshold: parseInt(command[5]),
                touchReleaseThreshold: parseInt(command[6])
            };
            break;
    }

    currentStateDOM.textContent = State.miniHakkeroState.currentState;
    chargeStateDOM.textContent = State.miniHakkeroState.chargeState;
    batterySenseDOM.textContent = String(State.miniHakkeroState.batterySenseReading);
    batterySenseVoltageDOM.textContent = `${(State.miniHakkeroState.batterySenseReading * 3.3 / 4095).toFixed(2)}`;
    statSenseReadingDOM.textContent = String(State.miniHakkeroState.statSenseReading);
    statSenseVoltageDOM.textContent = `${(State.miniHakkeroState.statSenseReading * 3.3 / 4095).toFixed(2)}`;
    usbSenseReadingDOM.textContent = String(State.miniHakkeroState.usbSenseReading);
    usbSenseReadingVoltageDOM.textContent = `${(State.miniHakkeroState.usbSenseReading * 3.3 / 4095).toFixed(2)}`;
}
