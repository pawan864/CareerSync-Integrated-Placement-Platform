import { useEffect, useRef } from 'react';

/**
 * Shared polling hook that pauses when tab is hidden, deduplicates overlapping requests,
 * and aborts in-flight requests cleanly on unmount or dependency changes.
 *
 * @param {(signal: AbortSignal) => Promise<any> | any} fetcher Async fetch callback
 * @param {number} intervalMs Polling interval in milliseconds
 * @param {boolean} enabled Whether polling is active
 * @param {Array} deps Additional dependencies that trigger an immediate refresh
 */
export function usePolling(fetcher, intervalMs = 5000, enabled = true, deps = []) {
    const fetcherRef = useRef(fetcher);
    fetcherRef.current = fetcher;

    useEffect(() => {
        if (!enabled) return undefined;

        let activeController = null;
        let inFlight = false;
        let isDisposed = false;

        const runTick = async () => {
            if (isDisposed || inFlight) return;
            if (typeof document !== 'undefined' && document.hidden) return;

            if (activeController) {
                activeController.abort();
            }
            activeController = typeof AbortController !== 'undefined' ? new AbortController() : null;
            inFlight = true;
            try {
                await fetcherRef.current?.(activeController?.signal);
            } catch (err) {
                if (err?.name !== 'CanceledError' && err?.name !== 'AbortError' && err?.code !== 'ERR_CANCELED') {
                    // Errors handled inside fetcher
                }
            } finally {
                inFlight = false;
            }
        };

        runTick();

        const intervalId = intervalMs > 0 ? setInterval(runTick, intervalMs) : null;
        const handleVisibility = () => {
            if (!document.hidden) {
                runTick();
            }
        };

        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', handleVisibility);
        }

        return () => {
            isDisposed = true;
            if (intervalId) clearInterval(intervalId);
            if (activeController) activeController.abort();
            if (typeof document !== 'undefined') {
                document.removeEventListener('visibilitychange', handleVisibility);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, intervalMs, ...deps]);
}

export default usePolling;
