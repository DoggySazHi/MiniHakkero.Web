type Writeable = (data: string) => void;

const outgoingCommands: { [command: string]: string; } = {};

function queueCommand(command: string, data: string = "") {
    if (command in outgoingCommands) {
        return false;
    }

    outgoingCommands[command] = data;
    return true;
}

function setLogSpeed(write: Writeable, speed: number) {
    if (!queueCommand("x0", `${speed}`)) return;
    write(`x0 ${speed}`);
}

function setWebPrint(write: Writeable, active: boolean) {
    const activeString = active ? "1" : "0";
    if (!queueCommand("x1", activeString)) return;
    write(`x1 ${activeString}`);
}

function setPrettyPrint(write: Writeable, active: boolean) {
    const activeString = active ? "1" : "0";
    if (!queueCommand("x2", activeString)) return;
    write(`x2 ${activeString}`);
}

function setTouchPinConfig(
    write: Writeable,
    pin: number,
    touchBaseline: number,
    touchPressThreshold: number,
    touchReleaseThreshold: number
) {
    const configString = `${pin} ${touchBaseline} ${touchPressThreshold} ${touchReleaseThreshold}`;
    if (!queueCommand("x3", configString)) return;
    write(`x3 ${configString}`);
}

function saveConfig(write: Writeable) {
    if (!queueCommand("x4")) return;
    write(`x4`);
}

function loadConfig(write: Writeable) {
    if (!queueCommand("x5")) return;
    write(`x5`);
}

function rebootToBootloader(write: Writeable) {
    if (!queueCommand("x6")) return;
    write(`x6`);
}
