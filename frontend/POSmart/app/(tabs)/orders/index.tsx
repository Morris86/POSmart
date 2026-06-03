import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Alert,
} from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { Feather } from "@expo/vector-icons";
import { ThemeColors, useTheme } from "@/theme/colors";
import { useOrder } from "@/context/orderContext";
import { Order, OrderPUT, OrderStatus } from "@/Interfaces/intefaces";
import { useNavigationPath } from "@/lib/navigationContext";
import { router } from "expo-router";
import { openWebsite } from "@/util/Payments/openSite";
import { useUpdateOrder } from "@/hooks/Ordering/useUpdateOrder";
import { useCreateRefund } from "@/hooks/Payments/useCreateRefund";
import AsyncStorage from "@react-native-async-storage/async-storage";

const HIDDEN_ORDERS_KEY = "hidden_orders_v1";


const STATUS_FILTERS: { id: "all" | OrderStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "OPEN", label: "Open" },
  { id: "PAID", label: "Paid" },
  { id: "PENDING", label: "Pending" },
  { id: "CANCELLED", label: "Cancelled" },
];

const VISIBILITY_FILTERS: {
  id: "visible" | "hidden" | "all";
  label: string;
}[] = [
    { id: "visible", label: "Visible" },
    { id: "hidden", label: "Hidden" },
    { id: "all", label: "All" },
  ];

export default function OrderHistoryScreen() {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const { orders, switchOrder } = useOrder()
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [visibilityFilter, setVisibilityFilter] = useState<"visible" | "hidden" | "all">("visible");
  const [response, setResponse] = useState<Order>()
  const [error, setError] = useState('')
  const [refund, setRefund] = useState()
  const [hiddenOrderNumbers, setHiddenOrderNumbers] = useState<number[]>([]);

  useEffect(() => {
    const loadHiddenOrders = async () => {
      try {
        const stored = await AsyncStorage.getItem(HIDDEN_ORDERS_KEY);
        if (stored) {
          setHiddenOrderNumbers(JSON.parse(stored));
        }
      } catch (e) {
        console.log("Failed to load hidden orders", e);
      }
    };

    loadHiddenOrders();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(
      HIDDEN_ORDERS_KEY,
      JSON.stringify(hiddenOrderNumbers)
    ).catch((e) => console.log("Failed to save hidden orders", e));
  }, [hiddenOrderNumbers]);

  const filteredOrders = useMemo(() => {
    return Object.entries(orders).filter(([key, order]) => {
      const orderNumber = Number(key);
      const matchesStatus = statusFilter === "all" || order.status === statusFilter;
      const isHidden = hiddenOrderNumbers.includes(orderNumber);
      const matchesVisibility =
        visibilityFilter === "all"
          ? true
          : visibilityFilter === "hidden"
            ? isHidden
            : !isHidden;

      return matchesStatus && matchesVisibility;
    });
  }, [hiddenOrderNumbers, orders, statusFilter, visibilityFilter]);

  const toggleOrderHidden = (orderNumber: number) => {
    setHiddenOrderNumbers((prev) =>
      prev.includes(orderNumber)
        ? prev.filter((id) => id !== orderNumber)
        : [...prev, orderNumber]
    );
  };

  const updateOrderMutation = useUpdateOrder(
    (resp) => setResponse(resp),
    (error) => setError(error.message)
  )

  const createRefundMutation = useCreateRefund(
    (resp) => setRefund(resp),
    (error) => setError(error.message)
  )

  return (
    <View style={styles.screen}>
      {/* Header: title + filters */}
      <View style={styles.header}>
        <Text style={styles.title}>Order History</Text>
      </View>

      <View style={styles.filterSection}>
        <View style={styles.filterColumnsRow}>
          <View style={styles.filterColumn}>
            <Text style={styles.filterSectionLabel}>Status</Text>
            <View style={styles.filtersRow}>
              {STATUS_FILTERS.map((filter) => {
                const isActive = filter.id === statusFilter;
                return (
                  <Pressable
                    key={filter.id}
                    style={({ pressed }) => [
                      styles.filterChip,
                      isActive && styles.filterChipActive,
                      pressed && styles.filterChipPressed,
                    ]}
                    onPress={() => setStatusFilter(filter.id)}
                  >
                    <Text
                      style={[
                        styles.filterChipLabel,
                        isActive && styles.filterChipLabelActive,
                      ]}
                    >
                      {filter.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={[styles.filterColumn, styles.visibilityColumn]}>
            <View style={styles.visibilityGroup}>
              <Text style={styles.filterSectionLabel}>Visibility</Text>
              <View style={[styles.filtersRow, styles.visibilityFiltersRow]}>
                {VISIBILITY_FILTERS.map((filter) => {
                  const isActive = filter.id === visibilityFilter;
                  return (
                    <Pressable
                      key={filter.id}
                      style={({ pressed }) => [
                        styles.filterChip,
                        isActive && styles.filterChipActive,
                        pressed && styles.filterChipPressed,
                      ]}
                      onPress={() => setVisibilityFilter(filter.id)}
                    >
                      <Text
                        style={[
                          styles.filterChipLabel,
                          isActive && styles.filterChipLabelActive,
                        ]}
                      >
                        {filter.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* Orders list */}
      <View style={styles.listContainer}>
        <FlatList
          data={filteredOrders}
          keyExtractor={([key]) => key}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No orders match this filter.</Text>
            </View>
          }
          renderItem={({ item: [key, item] }) => (
            <OrderRow
              order={item}
              orderNumber={Number(key)}
              switchOrder={switchOrder}
              isHidden={hiddenOrderNumbers.includes(Number(key))}
              onToggleHidden={toggleOrderHidden}
              styles={styles}
              createRefundMutation={createRefundMutation}
              updateOrderMutation={updateOrderMutation}
              error={error}
              setError={setError}
            />
          )}
        />
      </View>
    </View>
  );
}

type OrderRowProps = {
  order: Order;
  orderNumber: number;
  switchOrder: (orderNumber: number) => void;
  isHidden: boolean;
  onToggleHidden: (orderNumber: number) => void;
  styles: ReturnType<typeof createStyles>;
  error: string,
  setError: (error: string) => void
  createRefundMutation: ReturnType<typeof useCreateRefund>;
  updateOrderMutation: ReturnType<typeof useUpdateOrder>;
};

function OrderRow({
  order,
  orderNumber,
  switchOrder,
  isHidden,
  onToggleHidden,
  styles,
  error,
  setError,
  createRefundMutation,
  updateOrderMutation,
}: OrderRowProps) {
  const { setSelectedPath } = useNavigationPath()
  const [isSwipeInteracting, setIsSwipeInteracting] = useState(false);
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const hadHorizontalSwipe = useRef(false);
  const statusColor =
    order.status === "OPEN"
      ? "#E67E22" // orange-ish for in progress
      : order.status === "PAID"
        ? "#27AE60"
        : order.status === "REFUNDED"
          ? "#724dad"
          : "#E74C3C";

  const statusLabel =
    order.status === "OPEN"
      ? "New Order"
      : order.status === "PAID"
        ? "Completed"
        : order.status === "PENDING"
          ? "In Progress"
          : order.status === "REFUNDED"
            ? "Refunded"
            : "Cancelled";

  // Super simple time formatting for now
  const createdAtLabel = new Date(order.createdAt).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const toggleLabel = isHidden ? "Unhide" : "Hide";
  const toggleIcon = isHidden ? "eye-off" : "eye";

  const handleRefund = async (order: Order) => {
    if (!order.paymentIntentId) {
      Alert.alert("No payment found for this order")
      return
    }

    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(
        "Are you sure?",
        undefined,
        [
          { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
          { text: "Yes", onPress: () => resolve(true) },
        ]
      )
    })

    if (!confirmed) return
    const resp: any = await createRefundMutation.mutateAsync(order.paymentIntentId)
    if (resp.status === 'succeeded') {
      setError('')
      let orderObj: OrderPUT = { ...order, status: 'REFUNDED', tableId: null }
      await updateOrderMutation.mutateAsync({ order: orderObj, status: 'REFUNDED' })
    }
    if (error) console.log(error)
  }

  return (
    <Swipeable
      overshootLeft={false}
      onSwipeableWillOpen={() => setIsSwipeInteracting(true)}
      onSwipeableOpen={() => setIsSwipeInteracting(true)}
      onSwipeableWillClose={() => setIsSwipeInteracting(false)}
      onSwipeableClose={() => setIsSwipeInteracting(false)}
      renderLeftActions={() => {
        const showRefund = order.status !== "REFUNDED" && order.status === "PAID";

        return (
          <View style={styles.swipeActionWrap}>
            <Pressable
              style={({ pressed }) => [
                styles.swipeActionButton,
                pressed && styles.swipeActionButtonPressed,
              ]}
              onPress={() => onToggleHidden(orderNumber)}
            >
              <Feather name={toggleIcon} size={16} color="#F9FAFB" />
              <Text style={styles.swipeActionText}>{toggleLabel}</Text>
            </Pressable>

            {showRefund && (
              <Pressable
                style={({ pressed }) => [
                  styles.swipeActionRefund,
                  pressed && styles.swipeActionButtonPressed,
                ]}
                onPress={() => handleRefund(order)}
              >
                <Feather name="rotate-ccw" size={16} color="#F9FAFB" />
                <Text style={styles.swipeActionText}>Refund</Text>
              </Pressable>
            )}
          </View>
        );
      }}
    >
      <Pressable
        style={({ pressed }) => [
          styles.orderRow,
          isHidden && styles.orderRowHidden,
          pressed && styles.orderRowPressed,
        ]}
        disabled={isSwipeInteracting}
        onPressIn={(event) => {
          touchStartX.current = event.nativeEvent.pageX;
          touchStartY.current = event.nativeEvent.pageY;
          hadHorizontalSwipe.current = false;
        }}
        onTouchMove={(event) => {
          const dx = Math.abs(event.nativeEvent.pageX - touchStartX.current);
          const dy = Math.abs(event.nativeEvent.pageY - touchStartY.current);
          if (dx > 8 && dx > dy) {
            hadHorizontalSwipe.current = true;
          }
        }}
        onPressOut={() => {
          requestAnimationFrame(() => {
            hadHorizontalSwipe.current = false;
          });
        }}
        onPress={() => {
          if (isSwipeInteracting || hadHorizontalSwipe.current) {
            return;
          }
          if (order.status === 'OPEN' || order.status === 'PENDING') {
            console.log(order)
            switchOrder(orderNumber)
            setSelectedPath("/(tabs)/menu")
            router.push('/(tabs)/menu')
          } else if (order.status === 'CANCELLED') {
            Alert.alert("Can't select cancelled orders")
          } else {
            Alert.alert(
              "Would you like to view this order's receipt?",
              undefined,
              [
                { text: "Cancel", style: "cancel" },
                {
                  text: "View Receipt",
                  onPress: () => {
                    if (order.recUrl)
                      openWebsite(order.recUrl)
                  },
                },
              ]
            )
          }
        }}
      >
        <View style={styles.orderLeft}>
          <View style={styles.orderTitleRow}>
            <Text style={styles.orderNumber}>#{orderNumber}</Text>
            <View style={styles.statusPill}>
              <View
                style={[styles.statusDot, { backgroundColor: statusColor }]}
              />
              <Text style={styles.statusLabel}>{statusLabel}</Text>
            </View>
          </View>

          <Text style={styles.orderSubText}>{createdAtLabel}</Text>
        </View>

        <View style={styles.orderRight}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>${order.total.toFixed(2)}</Text>
        </View>
      </Pressable>
    </Swipeable>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: C.background,
      paddingVertical: 16,
    },

    /* HEADER */

    header: {
      marginBottom: 12,
      paddingHorizontal: 16,
    },
    title: {
      fontSize: 30,
      fontWeight: "700",
      color: C.text,
    },
    filterSection: {
      paddingHorizontal: 16,
      marginBottom: 12,
    },
    filterColumnsRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 100,
    },
    filterColumn: {
      flex: 1,
    },
    visibilityColumn: {
      alignItems: "flex-end",
    },
    visibilityGroup: {
      alignItems: "flex-start",
    },
    visibilityFiltersRow: {
      alignSelf: "flex-start",
    },
    filterSectionLabel: {
      fontSize: 13,
      color: C.subtext,
      marginBottom: 8,
      fontWeight: "600",
    },
    filtersRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 0,
      flexWrap: "wrap",
      gap: 8,
    },
    filterChip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 30,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.surface,
    },
    filterChipActive: {
      backgroundColor: C.brand,
      borderColor: C.brand,
    },
    filterChipPressed: {
      opacity: 0.5,
    },
    filterChipLabel: {
      fontSize: 18,
      fontWeight: "500",
      color: C.text,
    },
    filterChipLabelActive: {
      color: C.brandTextButton,
    },

    /* LIST */

    listContainer: {
      flex: 1,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: C.border,
      backgroundColor: C.surface,
      overflow: "hidden",
    },
    listContent: {
      paddingVertical: 8,
    },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 28,
    },
    emptyText: {
      color: C.subtext,
      fontSize: 14,
    },

    orderRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
      backgroundColor: C.surface,
    },
    orderRowPressed: {
      opacity: 0.9,
    },
    orderRowHidden: {
      opacity: 0.75,
    },
    orderLeft: {
      flex: 1,
      paddingRight: 12,
    },
    orderRight: {
      alignItems: "flex-end",
      justifyContent: "center",
    },

    orderTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 4,
    },
    orderNumber: {
      fontSize: 16,
      fontWeight: "700",
      color: C.text,
      marginRight: 8,
    },

    statusPill: {
      flexDirection: "row",
      alignItems: "center",
      borderRadius: 999,
      backgroundColor: C.surface,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 8,
      paddingVertical: 2,
    },
    statusDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginRight: 4,
    },
    statusLabel: {
      fontSize: 11,
      color: C.subtext,
    },

    orderSubText: {
      fontSize: 12,
      color: C.subtext,
    },

    totalLabel: {
      fontSize: 11,
      color: C.subtext,
      marginBottom: 2,
    },
    totalValue: {
      fontSize: 16,
      fontWeight: "700",
      color: C.text,
    },
    swipeActionWrap: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingLeft: 12,
    },

    swipeActionButton: {
      width: 84,
      height: 54,
      borderRadius: 14,
      backgroundColor: "#1F2937",
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
    },

    swipeActionRefund: {
      width: 84,
      height: 54,
      borderRadius: 14,
      backgroundColor: "#ad182c",
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
    },
    swipeActionButtonPressed: {
      opacity: 0.8,
    },
    swipeActionText: {
      color: "#F9FAFB",
      fontSize: 12,
      fontWeight: "700",
    },
  });
