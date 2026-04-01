import { useEffect, useMemo, useState } from "react";
import NetInfo, { type NetInfoState } from "@react-native-community/netinfo";

export interface NetworkStatus {
  isConnected: boolean;
  isInternetReachable: boolean | null;
}

export function isOnlineStatus(status: NetworkStatus): boolean {
  if (!status.isConnected) return false;
  if (status.isInternetReachable === false) return false;
  return true;
}

function mapState(state: NetInfoState): NetworkStatus {
  return {
    isConnected: state.isConnected ?? false,
    isInternetReachable: state.isInternetReachable,
  };
}

export async function fetchNetworkStatus(): Promise<NetworkStatus> {
  const state = await NetInfo.fetch();
  return mapState(state);
}

export type NetworkUnsubscribe = () => void;

export function subscribeNetworkStatus(
  onChange: (status: NetworkStatus) => void,
): NetworkUnsubscribe {
  return NetInfo.addEventListener((state) => {
    onChange(mapState(state));
  });
}

export function useNetworkStatus(): NetworkStatus & {
  isOnline: boolean;
  isOffline: boolean;
} {
  const [status, setStatus] = useState<NetworkStatus>({
    isConnected: true,
    isInternetReachable: null,
  });

  useEffect(() => {
    let active = true;
    NetInfo.fetch()
      .then((state) => {
        if (active) setStatus(mapState(state));
      })
      .catch(() => {
        if (active)
          setStatus({ isConnected: false, isInternetReachable: false });
      });

    const unsubscribe = subscribeNetworkStatus((next) => {
      setStatus(next);
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return useMemo(
    () => ({
      ...status,
      isOnline: isOnlineStatus(status),
      isOffline: !isOnlineStatus(status),
    }),
    [status],
  );
}
