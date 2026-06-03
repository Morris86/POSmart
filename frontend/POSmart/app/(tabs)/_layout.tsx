import AppShell from "@/components/AppShell";
import { OrderProvider } from "@/context/orderContext";
import { TableLayoutProvider } from "@/context/tableLayoutContext";
import { NavigationProvider } from "@/lib/navigationContext";
import { fetchConnectionToken } from "@/queries/Stripe";
import { isSupported } from "@/app/_layout";
import { Stack, useRouter } from "expo-router";
import { logout } from "@/util/Users/userUtils";
import { useQueryClient } from "@tanstack/react-query";


let StripeTerminalProvider: any = null;
if (isSupported) {
  StripeTerminalProvider =
    require("@stripe/stripe-terminal-react-native").StripeTerminalProvider;
}

export default function TabsLayout() {
  const router = useRouter();
  const qC = useQueryClient()

  const handleLogout = async () => {
    await logout()
    qC.clear()
    router.replace("/(auth)/login");
  };

  const inner = (
    
      <NavigationProvider>
        <OrderProvider>
          <TableLayoutProvider>
            <AppShell onLogout={handleLogout}>
              <Stack screenOptions={{ headerShown: false }}>
                {/* Top-level "tabs" (sidebar destinations) — NO animation */}
                <Stack.Screen name="menu/index" options={{ animation: "none" }} />
                <Stack.Screen name="orders/index" options={{ animation: "none" }} />
                <Stack.Screen name="payment/index" options={{ animation: "none" }} />
                <Stack.Screen name="tables/index" options={{ animation: "none" }} />
                <Stack.Screen name="settings" options={{ animation: "none" }} />
              </Stack>
            </AppShell>
          </TableLayoutProvider>
        </OrderProvider>
      </NavigationProvider>
  );

  if (!isSupported) return inner;

  return (
    <StripeTerminalProvider logLevel="verbose" tokenProvider={fetchConnectionToken}>
      {inner}
    </StripeTerminalProvider>
  );
}