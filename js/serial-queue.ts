export const OutgoingCommands: { [command: string]: string; } = {};

export async function queueCommand(command: string, data: string = "") {
    if (command in OutgoingCommands) {
        return false;
    }

    if (Object.keys(OutgoingCommands).length >= 1) {
        // Wait for the previous command to be processed before sending a new one
        await new Promise<void>((resolve) => {
            const interval = setInterval(() => {
                if (Object.keys(OutgoingCommands).length === 0) {
                    clearInterval(interval);
                    resolve();
                }
            }, 10);
        });
    }

    OutgoingCommands[command] = data;
    return true;
}
