"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import ui from "@content/ui.nb.json";
import { useStatus } from "@/features/kit/StatusRegion";
import { Toast } from "@/features/kit/Toast";
import { createConnectivityStore, type ConnectivityStore } from "./connectivity";

interface Connectivity {
  online: boolean;
  /** Counts connectivity changes; lets UI tie its state to one offline period. */
  changes: number;
}

const ConnectivityContext = createContext<Connectivity>({ online: true, changes: 0 });

/** Online state for the Offline indicator. */
export function useConnectivity(): Connectivity {
  return useContext(ConnectivityContext);
}

const serverOnline = () => true;

/**
 * Tracks `online`/`offline` events. Each change (deduped on state) shows one Toast and
 * makes one status announcement; repeated events for the same state do nothing.
 */
export function ConnectivityProvider({ children }: { children: ReactNode }) {
  const [store] = useState<ConnectivityStore>(() =>
    createConnectivityStore(typeof window === "undefined" ? true : navigator.onLine),
  );
  const online = useSyncExternalStore(store.subscribe, store.get, serverOnline);
  const [toast, setToast] = useState<{ key: number; message: string } | null>(null);
  const [changes, setChanges] = useState(0);
  const announce = useStatus();

  useEffect(() => {
    const unsubscribe = store.subscribe((next) => {
      const message = next ? ui["online.status"] : ui["offline.status"];
      setChanges((n) => n + 1);
      setToast((prev) => ({ key: (prev?.key ?? 0) + 1, message }));
      announce(message);
    });
    const goOnline = () => store.set(true);
    const goOffline = () => store.set(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    // Catch a change between the first render (which seeded the store) and now.
    store.set(navigator.onLine);
    return () => {
      unsubscribe();
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, [store, announce]);

  return (
    <ConnectivityContext.Provider value={{ online, changes }}>
      {children}
      {toast && (
        // Above the bottom Tab bar (and its safe-area inset); low on the wall from desktop.
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--tab-bar-min-height)+env(safe-area-inset-bottom)+var(--spacing-4))] z-20 flex justify-center px-gutter-mobile desktop:bottom-(--spacing-6)">
          <Toast
            key={toast.key}
            message={toast.message}
            onDismiss={() => setToast(null)}
            className="pointer-events-auto"
          />
        </div>
      )}
    </ConnectivityContext.Provider>
  );
}
