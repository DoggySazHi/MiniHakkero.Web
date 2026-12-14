import { queueCommand } from "./serial-queue.ts";

export type Writeable = (data: string) => Promise<void>;

export async function setLogSpeed(write: Writeable, speed: number) {
    if (!await queueCommand("x0", `${speed}`)) return;
    await write(`x0 ${speed}`);
}

export async function setWebPrint(write: Writeable, active: boolean) {
    const activeString = active ? "1" : "0";
    if (!await queueCommand("x1", activeString)) return;
    await write(`x1 ${activeString}`);
}

export async function setPrettyPrint(write: Writeable, active: boolean) {
    const activeString = active ? "1" : "0";
    if (!await queueCommand("x2", activeString)) return;
    await write(`x2 ${activeString}`);
}

export async function setTouchPinConfig(
    write: Writeable,
    pin: number,
    touchBaseline: number,
    touchPressThreshold: number,
    touchReleaseThreshold: number
) {
    const configString = `${pin} ${touchBaseline} ${touchPressThreshold} ${touchReleaseThreshold}`;
    if (!await queueCommand("x3", configString)) return;
    await write(`x3 ${configString}`);
}

export async function saveConfig(write: Writeable) {
    if (!await queueCommand("x4")) return;
    await write(`x4`);
}

export async function loadConfig(write: Writeable) {
    if (!await queueCommand("x5")) return;
    await write(`x5`);
}

export async function rebootToBootloader(write: Writeable) {
    if (!await queueCommand("x6")) return;
    await write(`x6`);
}

export async function deleteConfig(write: Writeable) {
    if (!await queueCommand("x7")) return;
    await write(`x7`);
}
