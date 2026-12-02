export const OutgoingCommands: { [command: string]: string; } = {};

export async function queueCommand(command: string, data: string = "") {
    if (command in OutgoingCommands) {
        console.log(`command ${command} already queued, skipping`);
        return false;
    }

    if (Object.keys(OutgoingCommands).length >= 1) {
        console.log(`command ${command} queued, waiting for previous command to finish`);

        // Wait for the previous command to be processed before sending a new one
        await new Promise<void>((resolve) => {
            const interval = setInterval(() => {
                if (Object.keys(OutgoingCommands).length === 0) {
                    console.log(`previous command finished, sending command ${command}`);
                    clearInterval(interval);
                    resolve();
                }
            }, 10);
        });
    }

    OutgoingCommands[command] = data;
    return true;
}

export async function clearCommands() {
    for (const command in OutgoingCommands) {
        delete OutgoingCommands[command];
    }
}
