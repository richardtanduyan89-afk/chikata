import { useCallback, useEffect, useRef, useState } from 'react';

const LOCK_STORAGE_KEY = 'chikata:active_tab_v1';
const CHANNEL_NAME = 'chikata-tab-lock';
const LOCK_TTL_MS = 5000;
const HEARTBEAT_MS = 2000;

interface LockRecord {
    tabId: string;
    ts: number;
}

interface LockMessage {
    type: 'WHO_IS_ACTIVE' | 'ACTIVE' | 'TAKEOVER' | 'RELEASED';
    tabId: string;
}

function createTabId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function readLock(): LockRecord | null {
    try {
        const raw = window.localStorage.getItem(LOCK_STORAGE_KEY);
        if (!raw) {
            return null;
        }
        const parsed = JSON.parse(raw) as Partial<LockRecord>;
        if (typeof parsed.tabId === 'string' && typeof parsed.ts === 'number') {
            return { tabId: parsed.tabId, ts: parsed.ts };
        }
        return null;
    } catch {
        return null;
    }
}

function writeLock(tabId: string): void {
    try {
        const record: LockRecord = { tabId, ts: Date.now() };
        window.localStorage.setItem(LOCK_STORAGE_KEY, JSON.stringify(record));
    } catch {
        // Ignore storage quota or private-mode restrictions
    }
}

function clearOwnLock(tabId: string): void {
    try {
        const current = readLock();
        if (current && current.tabId === tabId) {
            window.localStorage.removeItem(LOCK_STORAGE_KEY);
        }
    } catch {
        // Ignore storage errors
    }
}

/**
 * Ensures only one Chikata tab/window is active per browser at a time,
 * preventing users from opening duplicate tabs and matching with themselves.
 */
export function useSingleTabLock(): {
    isDuplicateTab: boolean;
    takeOverTab: () => void;
} {
    const tabIdRef = useRef<string>(createTabId());
    const channelRef = useRef<BroadcastChannel | null>(null);

    const [isDuplicateTab, setIsDuplicateTab] = useState<boolean>(() => {
        if (typeof window === 'undefined') {
            return false;
        }
        const existing = readLock();
        return (
            existing !== null &&
            existing.tabId !== tabIdRef.current &&
            Date.now() - existing.ts < LOCK_TTL_MS
        );
    });

    const isDuplicateRef = useRef(isDuplicateTab);
    isDuplicateRef.current = isDuplicateTab;

    const takeOverTab = useCallback(() => {
        const myId = tabIdRef.current;
        writeLock(myId);
        isDuplicateRef.current = false;
        setIsDuplicateTab(false);
        channelRef.current?.postMessage({
            type: 'TAKEOVER',
            tabId: myId,
        } satisfies LockMessage);
    }, []);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        const myId = tabIdRef.current;

        if (!isDuplicateRef.current) {
            writeLock(myId);
        }

        const channel =
            typeof BroadcastChannel !== 'undefined'
                ? new BroadcastChannel(CHANNEL_NAME)
                : null;
        channelRef.current = channel;

        if (channel) {
            channel.onmessage = (event: MessageEvent<LockMessage>) => {
                const msg = event.data;
                if (!msg || msg.tabId === myId) {
                    return;
                }

                if (msg.type === 'WHO_IS_ACTIVE' && !isDuplicateRef.current) {
                    writeLock(myId);
                    channel.postMessage({
                        type: 'ACTIVE',
                        tabId: myId,
                    } satisfies LockMessage);
                } else if (msg.type === 'ACTIVE') {
                    // Another tab is already active; yield to it
                    isDuplicateRef.current = true;
                    setIsDuplicateTab(true);
                } else if (msg.type === 'TAKEOVER') {
                    isDuplicateRef.current = true;
                    setIsDuplicateTab(true);
                } else if (msg.type === 'RELEASED' && isDuplicateRef.current) {
                    // Previous active tab closed — automatically unlock this tab
                    writeLock(myId);
                    isDuplicateRef.current = false;
                    setIsDuplicateTab(false);
                }
            };

            // Ask if another tab is already open (catches tabs opened at the exact same moment)
            channel.postMessage({
                type: 'WHO_IS_ACTIVE',
                tabId: myId,
            } satisfies LockMessage);
        }

        const handleStorage = (event: StorageEvent) => {
            if (event.key !== LOCK_STORAGE_KEY) {
                return;
            }
            if (!event.newValue) {
                if (isDuplicateRef.current) {
                    writeLock(myId);
                    isDuplicateRef.current = false;
                    setIsDuplicateTab(false);
                }
                return;
            }

            try {
                const record = JSON.parse(event.newValue) as Partial<LockRecord>;
                if (typeof record.tabId === 'string' && record.tabId !== myId) {
                    isDuplicateRef.current = true;
                    setIsDuplicateTab(true);
                }
            } catch {
                // Ignore malformed storage data
            }
        };

        window.addEventListener('storage', handleStorage);

        const heartbeat = window.setInterval(() => {
            if (!isDuplicateRef.current) {
                writeLock(myId);
            } else {
                // If active tab crashed without releasing, reclaim once lock expires
                const current = readLock();
                if (!current || Date.now() - current.ts >= LOCK_TTL_MS) {
                    writeLock(myId);
                    isDuplicateRef.current = false;
                    setIsDuplicateTab(false);
                }
            }
        }, HEARTBEAT_MS);

        const release = () => {
            if (!isDuplicateRef.current) {
                clearOwnLock(myId);
                channel?.postMessage({
                    type: 'RELEASED',
                    tabId: myId,
                } satisfies LockMessage);
            }
        };

        const handleVisibility = () => {
            if (document.visibilityState !== 'visible') {
                return;
            }
            const current = readLock();
            if (
                current &&
                current.tabId !== myId &&
                Date.now() - current.ts < LOCK_TTL_MS
            ) {
                isDuplicateRef.current = true;
                setIsDuplicateTab(true);
            } else if (!isDuplicateRef.current) {
                writeLock(myId);
            }
        };

        document.addEventListener('visibilitychange', handleVisibility);
        window.addEventListener('pagehide', release);
        window.addEventListener('beforeunload', release);

        return () => {
            window.clearInterval(heartbeat);
            window.removeEventListener('storage', handleStorage);
            document.removeEventListener('visibilitychange', handleVisibility);
            window.removeEventListener('pagehide', release);
            window.removeEventListener('beforeunload', release);
            release();
            channel?.close();
            channelRef.current = null;
        };
    }, []);

    return {
        isDuplicateTab,
        takeOverTab,
    };
}
