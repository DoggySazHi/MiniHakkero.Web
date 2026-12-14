import { setWriter, onReceive } from "./serial-callback.ts";
import { clearCommands } from "./serial-queue.ts";
import { setLogSpeed, setWebPrint, setPrettyPrint, saveConfig, loadConfig, rebootToBootloader, deleteConfig } from "./serial-commands.ts";
import { resetState } from "./serial-state.ts";

let connectedDevice: SerialPort | null = null;
let activeReader: ReadableStreamDefaultReader<string> | null = null;
let keepRunning = false;

// TS helper function to avoid casting everywhere
function getElementById<T extends HTMLElement = HTMLElement>(id: string): T {
    const element = document.getElementById(id);
    return element as T;
}

const selectionModalDOM = getElementById("selection-modal");
const requestSerialPortDOM = getElementById<HTMLButtonElement>("request-serial-port");
const disconnectDOM = getElementById<HTMLButtonElement>("disconnect");
const saveDOM = getElementById<HTMLButtonElement>("save");
const loadDOM = getElementById<HTMLButtonElement>("load");
const deleteDOM = getElementById<HTMLButtonElement>("delete");
const bootselDOM = getElementById<HTMLButtonElement>("bootsel");
const statusDOM = getElementById("status");

if (!navigator.serial) {
    // Web Serial not supported :(
    getElementById("no-webserial-modal").style.display = "block";
} else {
    selectionModalDOM.style.display = "block";
}

requestSerialPortDOM.addEventListener("click", requestSerialPort);
disconnectDOM.addEventListener("click", disconnect);
saveDOM.addEventListener("click", async () => {
    await saveConfig(write);
});
loadDOM.addEventListener("click", async () => {
    await loadConfig(write);

    // reset user inputs here too
    [...document.querySelectorAll(".button-press-input, .button-release-input, .button-baseline-input")].forEach((o) => {
        const input = o as HTMLInputElement;
        input.value = "";
    });
});
deleteDOM.addEventListener("click", async () => {
    await deleteConfig(write);
});
bootselDOM.addEventListener("click", async () => {
    await rebootToBootloader(write);
});

listSerialPorts();

// Basically taken from https://developer.chrome.com/docs/capabilities/serial
class LineBreakTransformer implements Transformer<string, string> {
    private chunks = "";

    transform(chunk: string, controller: TransformStreamDefaultController<string>) {
        this.chunks += chunk;
        const lines = this.chunks.split("\n");
        this.chunks = lines.pop() ?? "";
        lines.forEach((line) => controller.enqueue(line));
    }

    flush(controller: TransformStreamDefaultController<string>) {
        controller.enqueue(this.chunks);
    }
}

async function listSerialPorts() {
    const ports = await navigator.serial.getPorts();
    const portList = getElementById<HTMLUListElement>("serial-port-list");
    getElementById("serial-port-count").textContent = String(ports.length);

    portList.innerHTML = "";
    ports.forEach((port) => {
        const portInClosure = port;
        const portItem = document.createElement("li");
        const portButton = document.createElement("button");
        portButton.textContent = JSON.stringify(portInClosure.getInfo());
        portButton.addEventListener("click", async () => {
            await portInClosure.open({ baudRate: 115200 });
            connectedDevice = portInClosure;
            connectedLoop(); // do NOT await
        });

        portItem.appendChild(portButton);
        portList.appendChild(portItem);
    });
}

async function requestSerialPort() {
    try {
        await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x2e8a }] });
        listSerialPorts();
    } catch (error) {
        console.error("Failed to request serial port:", error);
    }
}

async function connectedLoop() {
    if (!connectedDevice?.readable) {
        return;
    }

    keepRunning = true;
    statusDOM.textContent = "Connected";
    disconnectDOM.style.display = "block";
    selectionModalDOM.style.display = "none";

    // not awaited to allow the read loop
    afterConnect();
    setWriter(write);

    while (connectedDevice.readable && keepRunning) {
        const textDecoder = new TextDecoderStream();
        const lineBreakTransformer = new TransformStream(new LineBreakTransformer());
        const readableStreamClosed = connectedDevice.readable.pipeTo(textDecoder.writable as WritableStream<Uint8Array>);
        const lineBreakStream = textDecoder.readable.pipeThrough(lineBreakTransformer);
        const reader = lineBreakStream.getReader();
        activeReader = reader;

        try {
            while (true) {
                const { value, done } = await reader.read();
                if (done) {
                    break;
                }
                
                onReceive(value);
            }
        } catch (ex) {
            console.error("Error reading from port:", ex);
        } finally {
            reader.releaseLock();
            activeReader = null;
        }

        await readableStreamClosed.catch(() => { });
    }

    try {
        await connectedDevice.close();
    } catch (ex) {
        console.error("Error closing port:", ex);
    }

    connectedDevice = null;
    clearCommands();
    resetState();
    statusDOM.textContent = "Disconnected";
    disconnectDOM.style.display = "none";
    selectionModalDOM.style.display = "block";
}

async function write(data: string) {
    if (!connectedDevice?.writable) {
        return;
    }

    if (!data.endsWith("\n")) {
        data += "\n";
    }

    const dataBytes = new TextEncoder().encode(data);

    const writer = connectedDevice.writable.getWriter();
    try {
        await writer.write(dataBytes);
    } finally {
        writer.releaseLock();
    }
}

async function afterConnect() {
    await setLogSpeed(write, 32);
    await setWebPrint(write, true);
    await setPrettyPrint(write, false);
}

async function beforeDisconnect() {
    await setWebPrint(write, false);
    await setPrettyPrint(write, true);
    await setLogSpeed(write, 1000);
}

async function disconnect() {
    if (!activeReader || !connectedDevice) {
        return;
    }

    await beforeDisconnect();

    keepRunning = false;
    statusDOM.textContent = "Disconnecting...";
    disconnectDOM.style.display = "none";
    await activeReader.cancel();
}
