import { OutgoingCommands } from "./serial-queue.ts";
import { State, toChargeState, toStateMachineState } from "./serial-state.ts";
import { setTouchPinConfig } from "./serial-commands.ts";
import type { Writeable } from "./serial-commands.ts";

const logOutputDOM = document.getElementById("logs") as HTMLPreElement;
const currentStateDOM = document.getElementById("current-state") as HTMLSpanElement;
const chargeStateDOM = document.getElementById("charge-state") as HTMLSpanElement;
const batterySenseDOM = document.getElementById("battery-sense-reading") as HTMLSpanElement;
const batterySenseVoltageDOM = document.getElementById("battery-sense-reading-voltage") as HTMLSpanElement;
const statSenseReadingDOM = document.getElementById("stat-sense-reading") as HTMLSpanElement;
const statSenseVoltageDOM = document.getElementById("stat-sense-reading-voltage") as HTMLSpanElement;
const usbSenseReadingDOM = document.getElementById("usb-sense-reading") as HTMLSpanElement;
const usbSenseReadingVoltageDOM = document.getElementById("usb-sense-reading-voltage") as HTMLSpanElement;

const buttonListDOM = document.querySelector(".button-list") as HTMLDivElement;
const touchButtonDisplayDOM = document.querySelector(".button-display") as HTMLDivElement; // Template

let Write: Writeable | null = null;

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

export function setWriter(write: Writeable) {
    Write = write;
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
                state: command[2] === "1",
                isTouchButton: command[3] === "1",
                touchReading: parseInt(command[4]),
                touchBaseline: parseInt(command[5]),
                touchPressThreshold: parseInt(command[6]),
                touchReleaseThreshold: parseInt(command[7])
            };
            break;
    }

    currentStateDOM.textContent = State.miniHakkeroState.currentState;
    chargeStateDOM.textContent = State.miniHakkeroState.chargeState;
    batterySenseDOM.textContent = String(State.miniHakkeroState.batterySenseReading);
    batterySenseVoltageDOM.textContent = `${(State.miniHakkeroState.batterySenseReading * 3.3 / 4095 * 2).toFixed(2)}`;
    statSenseReadingDOM.textContent = String(State.miniHakkeroState.statSenseReading);
    statSenseVoltageDOM.textContent = `${(State.miniHakkeroState.statSenseReading * 3.3 / 4095 * 2).toFixed(2)}`;
    usbSenseReadingDOM.textContent = String(State.miniHakkeroState.usbSenseReading);
    usbSenseReadingVoltageDOM.textContent = `${(State.miniHakkeroState.usbSenseReading * 3.3 / 4095 * 2).toFixed(2)}`;

    for (let i = 0; i < State.buttonStates.length; i++) {
        const buttonState = State.buttonStates[i];

        // Check if the DOM element exists for it
        let buttonDisplayDOM = buttonListDOM.querySelector(`.button-display:nth-child(${i + 1})`) as HTMLDivElement;
        if (buttonDisplayDOM == null) {
            // Guaranteed to be in order because of array
            buttonDisplayDOM = touchButtonDisplayDOM.cloneNode(true) as HTMLDivElement;
            buttonListDOM.appendChild(buttonDisplayDOM);
        }

        // Bind event listeners if not already bound
        if (buttonDisplayDOM.dataset.listenerIndex !== `${i}`) {
            buttonDisplayDOM.dataset.listenerIndex = `${i}`;
            addTouchConfigListeners(buttonDisplayDOM, i);
        }

        buttonDisplayDOM.style.display = "flex";

        const buttonStateDOM = buttonDisplayDOM.querySelector(".button-state") as HTMLDivElement;
        const buttonIndicatorDOM = buttonDisplayDOM.querySelector(".button-indicator") as HTMLDivElement;
        // const buttonRangeDOM = buttonDisplayDOM.querySelector(".button-range") as HTMLDivElement;
        const buttonValueDOM = buttonDisplayDOM.querySelector(".button-value") as HTMLDivElement;
        const buttonPressThresholdDOM = buttonDisplayDOM.querySelector(".button-press-threshold") as HTMLDivElement;
        const buttonReleaseThresholdDOM = buttonDisplayDOM.querySelector(".button-release-threshold") as HTMLDivElement;
        const buttonPressInputDOM = buttonDisplayDOM.querySelector(".button-press-input") as HTMLInputElement;
        const buttonReleaseInputDOM = buttonDisplayDOM.querySelector(".button-release-input") as HTMLInputElement;
        const buttonBaselineInputDOM = buttonDisplayDOM.querySelector(".button-baseline-input") as HTMLInputElement;
        const buttonValueInputDOM = buttonDisplayDOM.querySelector(".button-value-input") as HTMLInputElement;

        const thresholdMax = 8000; // Set by firmware, I'd hope

        buttonStateDOM.textContent = buttonState.state ? "ON" : "OFF";
        buttonIndicatorDOM.style.backgroundColor = buttonState.state ? "white" : "black";
        buttonValueDOM.style.height = buttonState.isTouchButton ?
            `${buttonState.touchReading / thresholdMax * 10}ex`:
            (buttonState.state ? "10ex" : "0ex")
        buttonPressThresholdDOM.style.display = buttonState.isTouchButton ? "block" : "none";
        buttonPressThresholdDOM.style.top = `${buttonState.touchPressThreshold / thresholdMax * 100}%`;
        buttonReleaseThresholdDOM.style.display = buttonState.isTouchButton ? "block" : "none";
        buttonReleaseThresholdDOM.style.top = `${buttonState.touchReleaseThreshold / thresholdMax * 100}%`;
        buttonPressInputDOM.disabled = !buttonState.isTouchButton;
        if (buttonPressInputDOM.value === "" || parseInt(buttonPressInputDOM.value) === 0) {
            buttonPressInputDOM.value = `${buttonState.touchPressThreshold}`;
        }
        buttonReleaseInputDOM.disabled = !buttonState.isTouchButton;
        if (buttonReleaseInputDOM.value === "" || parseInt(buttonReleaseInputDOM.value) === 0) {
            buttonReleaseInputDOM.value = `${buttonState.touchReleaseThreshold}`;
        }
        buttonBaselineInputDOM.disabled = !buttonState.isTouchButton;
        if (buttonBaselineInputDOM.value === "" || parseInt(buttonBaselineInputDOM.value) === 0) {
            buttonBaselineInputDOM.value = `${buttonState.touchBaseline}`;
        }
        buttonValueInputDOM.value = `${buttonState.touchReading}`;
    }
}

// Only called once per button display, otherwise listeners pile up on every received line
function addTouchConfigListeners(buttonDisplayDOM: HTMLDivElement, buttonIndex: number) {
    const buttonPressInputDOM = buttonDisplayDOM.querySelector(".button-press-input") as HTMLInputElement;
    const buttonReleaseInputDOM = buttonDisplayDOM.querySelector(".button-release-input") as HTMLInputElement;
    const buttonBaselineInputDOM = buttonDisplayDOM.querySelector(".button-baseline-input") as HTMLInputElement;

    const onChange = async () => {
        if (Write == null) {
            return;
        }

        await setTouchPinConfig(
            Write,
            buttonIndex - State.buttonStates.reduce((o, item) => o + (item.isTouchButton ? 0 : 1), 0),
            parseInt(buttonBaselineInputDOM.value),
            parseInt(buttonPressInputDOM.value),
            parseInt(buttonReleaseInputDOM.value)
        );
    };

    buttonPressInputDOM.addEventListener("change", onChange);
    buttonReleaseInputDOM.addEventListener("change", onChange);
    buttonBaselineInputDOM.addEventListener("change", onChange);
}
