import AsyncStorage from "@react-native-async-storage/async-storage";
import { CostRegistration, Crop, DEFAULT_CROPS } from "./types";

const KEYS = {
  REGISTRATIONS: "@agrocostos/registrations",
  CROPS: "@agrocostos/crops",
  SYNC_QUEUE: "@agrocostos/syncQueue",
};

export async function loadRegistrations(): Promise<CostRegistration[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.REGISTRATIONS);
    if (!raw) return [];
    return JSON.parse(raw) as CostRegistration[];
  } catch {
    return [];
  }
}

export async function saveRegistrations(registrations: CostRegistration[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.REGISTRATIONS, JSON.stringify(registrations));
}

export async function loadCrops(): Promise<Crop[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.CROPS);
    if (!raw) return DEFAULT_CROPS;
    return JSON.parse(raw) as Crop[];
  } catch {
    return DEFAULT_CROPS;
  }
}

export async function saveCrops(crops: Crop[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.CROPS, JSON.stringify(crops));
}

export async function addToSyncQueue(registrationId: string): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SYNC_QUEUE);
    const queue: string[] = raw ? JSON.parse(raw) : [];
    if (!queue.includes(registrationId)) {
      queue.push(registrationId);
      await AsyncStorage.setItem(KEYS.SYNC_QUEUE, JSON.stringify(queue));
    }
  } catch {}
}

export async function removeFromSyncQueue(registrationId: string): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SYNC_QUEUE);
    const queue: string[] = raw ? JSON.parse(raw) : [];
    const updated = queue.filter((id) => id !== registrationId);
    await AsyncStorage.setItem(KEYS.SYNC_QUEUE, JSON.stringify(updated));
  } catch {}
}

export async function loadSyncQueue(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SYNC_QUEUE);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
