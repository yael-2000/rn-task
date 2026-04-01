import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useEffect } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AppErrorBoundary } from "./src/components/AppErrorBoundary";
import { OfflineIndicator } from "./src/components/OfflineIndicator";
import { useAuth } from "./src/hooks/useAuth";
import type { AppStackParamList } from "./src/navigation/types";
import ArticleDetailScreen from "./src/screens/ArticleDetailScreen";
import FeedScreen from "./src/screens/FeedScreen";
import LoginScreen from "./src/screens/LoginScreen";
import SavedScreen from "./src/screens/SavedScreen";
import { useAuthStore } from "./src/store/authStore";
import { useFeedStore } from "./src/store/feedStore";
import { colors } from "./src/theme/colors";
import { spacing } from "./src/theme/spacing";
import { typography } from "./src/theme/typography";

const Stack = createNativeStackNavigator<AppStackParamList>();

function BootstrapScreen() {
  return (
    <View style={styles.bootstrap}>
      <ActivityIndicator size="large" />
    </View>
  );
}

function AppStack() {
  const { logout } = useAuth();

  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Feed"
        component={FeedScreen}
        options={({ navigation }) => ({
          title: "ReadIt",
          headerRight: () => (
            <View style={styles.headerActions}>
              <Pressable
                onPress={() => navigation.navigate("Saved")}
                accessibilityRole="button"
                accessibilityLabel="Open saved articles"
              >
                <Text style={styles.link}>Saved</Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  void logout();
                }}
                accessibilityRole="button"
                accessibilityLabel="Logout"
              >
                <Text style={styles.link}>Logout</Text>
              </Pressable>
            </View>
          ),
          headerBackVisible: false,
        })}
      />
      <Stack.Screen
        name="Saved"
        component={SavedScreen}
        options={{ title: "Saved Articles" }}
      />
      <Stack.Screen
        name="Detail"
        component={ArticleDetailScreen}
        options={{ title: "Article", animation: "fade" }}
      />
    </Stack.Navigator>
  );
}

export default function App() {
  const hydrateFeed = useFeedStore((s) => s.hydrateApp);
  const bootstrapAuth = useAuthStore((s) => s.bootstrap);
  const authStatus = useAuthStore((s) => s.status);
  const tokenExpiresAt = useAuthStore((s) => s.tokenExpiresAt);
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    void Promise.all([hydrateFeed(), bootstrapAuth()]);
  }, [bootstrapAuth, hydrateFeed]);

  useEffect(() => {
    if (authStatus !== "authenticated" || !tokenExpiresAt) return;
    const msRemaining = tokenExpiresAt - Date.now();
    if (msRemaining <= 0) {
      void logout();
      return;
    }
    const timeoutId = setTimeout(() => {
      void logout();
    }, msRemaining);
    return () => clearTimeout(timeoutId);
  }, [authStatus, logout, tokenExpiresAt]);

  const bootstrapping = authStatus === "bootstrapping";

  return (
    <SafeAreaProvider>
      <AppErrorBoundary>
        <NavigationContainer>
          <View style={styles.container}>
            <OfflineIndicator />
            {bootstrapping ? (
              <BootstrapScreen />
            ) : authStatus === "authenticated" ? (
              <AppStack />
            ) : (
              <Stack.Navigator>
                <Stack.Screen
                  name="Login"
                  component={LoginScreen}
                  options={{ headerShown: false }}
                />
              </Stack.Navigator>
            )}
          </View>
        </NavigationContainer>
      </AppErrorBoundary>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  bootstrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  link: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: "600",
  },
});
