import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useNetworkStatus } from "../services/network.service";
import { colors } from "../theme/colors";

export function OfflineIndicator() {
  const { isOffline } = useNetworkStatus();
  const insets = useSafeAreaInsets();

  if (!isOffline) return null;

  return (
    <View
      style={[styles.banner, { paddingTop: Math.max(insets.top, 8) }]}
      accessibilityRole="alert"
    >
      <Text style={styles.text}>
        You are offline — showing cached content where available.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    zIndex: 20,
    elevation: 6,
    backgroundColor: colors.offlineBanner,
    paddingBottom: 10,
    paddingHorizontal: 16,
  },
  text: {
    color: colors.offlineText,
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
});
