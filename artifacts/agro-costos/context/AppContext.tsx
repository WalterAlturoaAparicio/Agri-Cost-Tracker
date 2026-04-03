import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import NetInfo from "@react-native-community/netinfo";
import {
  CostRegistration,
  Crop,
  DEFAULT_CROPS,
  SyncStatus,
  generateId,
  calculateTotalCost,
} from "@/lib/types";
import {
  loadRegistrations,
  saveRegistrations,
  loadCrops,
  saveCrops,
  addToSyncQueue,
  removeFromSyncQueue,
  loadSyncQueue,
} from "@/lib/storage";

interface AppContextValue {
  registrations: CostRegistration[];
  crops: Crop[];
  syncStatus: SyncStatus;
  isOnline: boolean;
  addRegistration: (reg: Omit<CostRegistration, "id" | "createdAt" | "updatedAt" | "synced" | "totalCost">) => Promise<CostRegistration>;
  updateRegistration: (id: string, updates: Partial<CostRegistration>) => Promise<void>;
  deleteRegistration: (id: string) => Promise<void>;
  addCrop: (crop: Omit<Crop, "id" | "isCustom">) => Promise<Crop>;
  deleteCrop: (id: string) => Promise<void>;
  syncData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [registrations, setRegistrations] = useState<CostRegistration[]>([]);
  const [crops, setCrops] = useState<Crop[]>(DEFAULT_CROPS);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [isOnline, setIsOnline] = useState(false);
  const syncTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    (async () => {
      const [regs, savedCrops] = await Promise.all([loadRegistrations(), loadCrops()]);
      setRegistrations(regs);
      setCrops(savedCrops);
    })();

    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(!!state.isConnected);
    });

    return () => {
      unsubscribe();
      if (syncTimeout.current) clearTimeout(syncTimeout.current);
    };
  }, []);

  useEffect(() => {
    if (isOnline && registrations.some((r) => !r.synced)) {
      syncTimeout.current = setTimeout(() => syncData(), 2000);
    }
  }, [isOnline]);

  const addRegistration = useCallback(
    async (reg: Omit<CostRegistration, "id" | "createdAt" | "updatedAt" | "synced" | "totalCost">): Promise<CostRegistration> => {
      const now = new Date().toISOString();
      const newReg: CostRegistration = {
        ...reg,
        id: generateId(),
        totalCost: calculateTotalCost(reg.costs),
        createdAt: now,
        updatedAt: now,
        synced: false,
      };
      const updated = [newReg, ...registrations];
      setRegistrations(updated);
      await saveRegistrations(updated);
      await addToSyncQueue(newReg.id);
      return newReg;
    },
    [registrations]
  );

  const updateRegistration = useCallback(
    async (id: string, updates: Partial<CostRegistration>): Promise<void> => {
      const updated = registrations.map((r) => {
        if (r.id !== id) return r;
        const merged = { ...r, ...updates, updatedAt: new Date().toISOString(), synced: false };
        if (updates.costs) merged.totalCost = calculateTotalCost(merged.costs);
        return merged;
      });
      setRegistrations(updated);
      await saveRegistrations(updated);
      await addToSyncQueue(id);
    },
    [registrations]
  );

  const deleteRegistration = useCallback(
    async (id: string): Promise<void> => {
      const updated = registrations.filter((r) => r.id !== id);
      setRegistrations(updated);
      await saveRegistrations(updated);
      await removeFromSyncQueue(id);
    },
    [registrations]
  );

  const addCrop = useCallback(
    async (crop: Omit<Crop, "id" | "isCustom">): Promise<Crop> => {
      const newCrop: Crop = {
        ...crop,
        id: generateId(),
        isCustom: true,
      };
      const updated = [...crops, newCrop];
      setCrops(updated);
      await saveCrops(updated);
      return newCrop;
    },
    [crops]
  );

  const deleteCrop = useCallback(
    async (id: string): Promise<void> => {
      const updated = crops.filter((c) => c.id !== id || !c.isCustom);
      setCrops(updated);
      await saveCrops(updated);
    },
    [crops]
  );

  const syncData = useCallback(async (): Promise<void> => {
    if (!isOnline) return;
    setSyncStatus("syncing");

    try {
      const queue = await loadSyncQueue();
      if (queue.length === 0) {
        setSyncStatus("idle");
        return;
      }

      const toSync = registrations.filter((r) => queue.includes(r.id));

      for (const reg of toSync) {
        try {
          await new Promise((resolve) => setTimeout(resolve, 200));
          await removeFromSyncQueue(reg.id);
        } catch {}
      }

      const updated = registrations.map((r) =>
        queue.includes(r.id) ? { ...r, synced: true } : r
      );
      setRegistrations(updated);
      await saveRegistrations(updated);
      setSyncStatus("idle");
    } catch {
      setSyncStatus("error");
    }
  }, [isOnline, registrations]);

  return (
    <AppContext.Provider
      value={{
        registrations,
        crops,
        syncStatus,
        isOnline,
        addRegistration,
        updateRegistration,
        deleteRegistration,
        addCrop,
        deleteCrop,
        syncData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
