let connectedDevice: SerialPort | null = null;

// TS helper function to avoid casting everywhere
function getElementById<T extends HTMLElement = HTMLElement>(id: string): T {
    const element = document.getElementById(id);
    return element as T;
}

const selectionModalDOM = getElementById("selection-modal");
const requestSerialPortDOM = getElementById<HTMLButtonElement>("request-serial-port");
const disconnectDOM = getElementById<HTMLButtonElement>("disconnect");
const statusDOM = getElementById("status");

if (!navigator.serial) {
    // Web Serial not supported :(
    getElementById("no-webserial-modal").style.display = "block";
} else {
    selectionModalDOM.style.display = "block";
}

requestSerialPortDOM.addEventListener("click", requestSerialPort);
disconnectDOM.addEventListener("click", disconnect);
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

    statusDOM.textContent = "Connected";
    disconnectDOM.style.display = "block";
    selectionModalDOM.style.display = "none";

    const textDecoder = new TextDecoderStream();
    const lineBreakTransformer = new TransformStream(new LineBreakTransformer());
    const readableStreamClosed = connectedDevice.readable.pipeTo(textDecoder.writable as WritableStream<Uint8Array>);
    const lineBreakStream = textDecoder.readable.pipeThrough(lineBreakTransformer);
    const reader = lineBreakStream.getReader();

    while (connectedDevice.readable) {
        try {
            while (true) {
                const { value, done } = await reader.read();
                if (done) {
                    break;
                }
                // TODO do something with this data
                console.log(value);
            }
        } finally {
            reader.releaseLock();
        }
    }

    await readableStreamClosed.catch(() => { });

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

async function disconnect() {
    if (!connectedDevice) {
        return;
    }

    await connectedDevice.close();
    connectedDevice = null;
}
