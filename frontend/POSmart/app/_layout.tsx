import { Stack } from "expo-router";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { LogBox, Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/theme/colors";

if (__DEV__) {
  require("react-native/Libraries/Utilities/HMRClient"); // ensures metro logging
  LogBox.ignoreAllLogs(false);
}

const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Used by the payment screen to decide whether Stripe Terminal is available.
export const isSupported = Platform.OS === "ios" && !isExpoGo;

// Make sure the app doesn't try to treat (tabs) as the only "root" group anymore.
export const unstable_settings = {
  anchor: "(auth)",
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <Stack
            screenOptions={{
              headerShown: false,
            }}
          />
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
