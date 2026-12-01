import { OutgoingCommands } from "./serial-queue.ts";

const logOutputDOM = document.getElementById("logs") as HTMLPreElement;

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
}
