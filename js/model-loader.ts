import type { Group } from "three";
import { ThreeMFLoader } from "three/addons/loaders/3MFLoader.js";

// const modelUrl = "https://github.com/DoggySazHi/MiniHakkero.CAD/releases/latest/download/Final.3mf";
const modelUrl = new URL("../img/Final.3mf", import.meta.url).href;
let modelCache: Group | null = null;

async function loadModelInternal(): Promise<Group> {
    const loader = new ThreeMFLoader();
    return await loader.loadAsync(modelUrl);
}

export async function loadModel(): Promise<Group> {
    if (modelCache) {
        return modelCache;
    }

    modelCache = await loadModelInternal();
    return modelCache;
}