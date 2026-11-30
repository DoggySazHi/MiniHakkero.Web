export type StateMachineState =
    "STATE_IDLE"
    | "STATE_READY"
    | "STATE_FIRE";

export type ChargeState =
    "CHARGE_NOT_CHARGING"
    | "CHARGE_CHARGING"
    | "CHARGE_FULLY_CHARGED";

export interface MiniHakkeroState {
    currentState: StateMachineState;
    chargeState: ChargeState;
    batterySenseReading: number;
    statSenseReading: number;
    usbSenseReading: number;
}

export interface ButtonState {
    state: boolean;
    isTouchButton: boolean;

    // Only applicable for touch buttons
    touchReading: number;
    touchBaseline: number;
    touchPressThreshold: number;
    touchReleaseThreshold: number;
}

export interface SerialState {
    miniHakkeroState: MiniHakkeroState;
    buttonStates: ButtonState[];
}

const DefaultState: SerialState = {
    miniHakkeroState: {
        currentState: "STATE_IDLE",
        chargeState: "CHARGE_NOT_CHARGING",
        batterySenseReading: 0,
        statSenseReading: 0,
        usbSenseReading: 0
    },
    buttonStates: []
};

// Shared global
export const State: SerialState = {
    miniHakkeroState: { ...DefaultState.miniHakkeroState },
    buttonStates: []
};

export function resetState() {
    State.miniHakkeroState = { ...DefaultState.miniHakkeroState };
    State.buttonStates = [];
}
