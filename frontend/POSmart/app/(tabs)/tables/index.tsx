import React, { useMemo, useRef, useState, useEffect } from "react";
import { View, Text, StyleSheet, Pressable, Animated, Alert } from "react-native";
import { useTableLayout } from "@/context/tableLayoutContext";
import {
  TableLayoutNode,
  TableMoveTarget,
  TableOrderPanelData,
  TableStatusLight,
} from "@/Interfaces/tables";
import { Order, OrderPOST, OrderPUT, OrderStatus } from "@/Interfaces/intefaces";
import { ThemeColors, useTheme } from "@/theme/colors";
import TableStatusPanel from "@/components/tables/TableStatusPanel";
import { useUpdateOrder } from "@/hooks/Ordering/useUpdateOrder";
import { useOrder } from "@/context/orderContext";
import { router } from "expo-router";
import { useNavigationPath } from "@/lib/navigationContext";

const PANEL_WIDTH = 380;
const STATUS_COLORS: Record<TableStatusLight, string> = {
  green: "#22C55E",
  yellow: "#F59E0B",
  red: "#EF4444",
};

const isOrderOccupyingTable = (table: TableLayoutNode | undefined) => {
  const status = table?.order?.status;
  return status === "OPEN" || status === "PENDING";
};

const tableLight = (table: TableLayoutNode | undefined): TableStatusLight => {
  if (!table) return "red";
  if (table.status === "DIRTY") return "red";
  if (isOrderOccupyingTable(table)) return "yellow";
  if (table.status === "OCCUPIED") return "yellow";
  return "green";
}

function formatFallbackOpenedLabel(seed: number) {
  const hour = 11 + (seed % 8);
  const minute = seed % 2 === 0 ? "05" : "20";
  return `${hour}:${minute} AM`;
}

function formatOpenedLabel(value: Date | string | undefined, seed: number) {
  if (!value) return formatFallbackOpenedLabel(seed);
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) return formatFallbackOpenedLabel(seed);

  return parsed.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

function mapOrderToPanelData(
  table: TableLayoutNode,
  order: Order
): TableOrderPanelData {
  const seed = table.number ?? table.tableId;

  return {
    orderId: order.id,
    ticketCode: `#${order.id.toString().padStart(4, "0")}`,
    status: order.status,
    openedAtLabel: formatOpenedLabel(order.createdAt, seed),
    serverLabel: order.serverId ? `Server #${order.serverId}` : "Unassigned",
    subtotal: order.subtotal,
    tax: order.tax,
    total: order.total,
    items: (order.items ?? []).map((item) => ({
      id: item.id,
      quantity: item.quantity,
      name: item.name,
      modifiers: item.options?.map((option) => option.name).filter(Boolean),
    })),
  };
}

export default function TablesScreen() {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const {
    layout,
    selectedFloorId,
    setSelectedFloorId,
    isLoading,
    error,
    refreshLayout,
  } = useTableLayout();
  const updateOrderMutation = useUpdateOrder();
  const { createOrder } = useOrder();
  const { setSelectedPath } = useNavigationPath()


  const floor = useMemo(
    () => layout.floors.find((f) => f.id === selectedFloorId),
    [layout, selectedFloorId]
  );

  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  const panelAnim = useRef(new Animated.Value(0)).current;
  const panelOpen = selectedTableId !== null;

  const selectedTable =
    floor?.tables.find((table) => table.tableId === selectedTableId) ?? undefined;

  const selectedOrder = useMemo(() => {
    if (!selectedTable) return null;
    if (selectedTable.order) {
      return mapOrderToPanelData(selectedTable, selectedTable.order);
    }
    return null;
  }, [selectedTable]);

  const moveTargets = useMemo(() => {
    if (!selectedTableId) return [];

    const allTargets = layout.floors.flatMap((f) =>
      f.tables.map<TableMoveTarget>((table) => ({
        id: table.tableId,
        floodId: table.floorId,
        number: table.number,
        floorLabel: f.label,
        tableId: table.tableId,
        isUnavailable: tableLight(table) !== "green",
      }))
    );

    return allTargets.filter((target) => target.tableId !== selectedTableId);
  }, [layout.floors, selectedTableId]);

  const [selectedMoveTargetId, setSelectedMoveTargetId] = useState<number | null>(null);

  useEffect(() => {
    setSelectedMoveTargetId(null);
  }, [selectedTableId]);

  useEffect(() => {
    Animated.timing(panelAnim, {
      toValue: panelOpen ? 1 : 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [panelAnim, panelOpen]);

  const panelTranslateX = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [PANEL_WIDTH, 0],
  });

  const backdropOpacity = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.2],
  });

  const closePanel = () => {
    setSelectedTableId(null);
  };

  const handleStartOrder = async () => {
    const tableId = selectedTable?.tableId;
    if (!tableId) return;

    const newOrder: OrderPOST = {
      status: 'OPEN',
      createdAt: new Date(),
      total: 0,
      subtotal: 0,
      tax: 0,
      tableId,
      items: [],
    };

    await createOrder(newOrder);
    closePanel();
    setSelectedPath("/(tabs)/menu")
    router.push('/(tabs)/menu');
  };

  const handleChangeStatus = async (nextStatus: OrderStatus) => {
    if (!selectedTable?.order) {
      Alert.alert("No active order", "This table does not have an active order.");
      return;
    }

    const orderUpdate: OrderPUT = {
      id: selectedTable.order.id,
      status: nextStatus,
      tableId: selectedTable.tableId,
    };

    try {
      await updateOrderMutation.mutateAsync({ order: orderUpdate, status: nextStatus });
    } catch {
      Alert.alert("Update failed", "Could not update order status.");
    }
  };

  const handleMoveOrder = async () => {
    if (!selectedMoveTargetId || !selectedTable?.order) return;

    const target = moveTargets.find((item) => item.id === selectedMoveTargetId);
    if (!target) return;

    const { id, status } = selectedTable.order;
    if (id == null || status == null) return;

    await updateOrderMutation.mutateAsync({
      order: { id: selectedTable.order.id, tableId: target.id },
      status,
    });

    setSelectedTableId(null)
  };

  if (isLoading && !layout.floors.length) {
    return (
      <View style={styles.stateScreen}>
        <Text style={styles.stateTitle}>Loading table layout...</Text>
      </View>
    );
  }

  if (error && !layout.floors.length) {
    return (
      <View style={styles.stateScreen}>
        <Text style={styles.stateTitle}>Could not load tables.</Text>
        <Pressable style={styles.retryBtn} onPress={refreshLayout}>
          <Text style={styles.retryBtnText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  if (!floor) {
    return (
      <View style={styles.stateScreen}>
        <Text style={styles.stateTitle}>No floor selected.</Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.floorRow}>
        {layout.floors.map((f) => {
          const active = f.id === selectedFloorId;
          return (
            <Pressable
              key={f.id}
              onPress={() => {
                setSelectedFloorId(f.id);
                setSelectedTableId(null);
              }}
              style={[styles.floorPill, active && styles.floorPillActive]}
            >
              <Text
                style={[
                  styles.floorPillText,
                  active && styles.floorPillTextActive,
                ]}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.canvas}>
        {floor.tables.map((table) => (
          <TableCard
            key={table.tableId}
            styles={styles}
            table={table}
            status={tableLight(table)}
            isSelected={selectedTableId === table.tableId}
            onPress={() => setSelectedTableId(table.tableId)}
          />
        ))}
      </View>

      <View
        style={styles.panelOverlay}
        pointerEvents={panelOpen ? "auto" : "none"}
      >
        <Pressable style={styles.panelBackdrop} onPress={closePanel}>
          <Animated.View
            pointerEvents="none"
            style={[styles.panelBackdropTint, { opacity: backdropOpacity }]}
          />
        </Pressable>

        <Animated.View
          style={[
            styles.panelSheet,
            { transform: [{ translateX: panelTranslateX }] },
          ]}
        >
          <TableStatusPanel
            tableId={selectedTable?.number ?? selectedTable?.tableId ?? 0}
            tableLight={tableLight(selectedTable)}
            order={selectedOrder}
            moveTargets={moveTargets}
            selectedMoveTargetId={selectedMoveTargetId}
            onClose={closePanel}
            onSelectMoveTarget={setSelectedMoveTargetId}
            onChangeStatus={handleChangeStatus}
            onMoveOrder={handleMoveOrder}
            onStartOrder={handleStartOrder}
            isLoading={updateOrderMutation.isPending}
          />
        </Animated.View>
      </View>
    </View>
  );
}

function TableCard({
  styles,
  table,
  status,
  isSelected,
  onPress,
}: {
  styles: ReturnType<typeof createStyles>;
  table: TableLayoutNode;
  status: TableStatusLight;
  isSelected: boolean;
  onPress: () => void;
}) {
  const shapeStyle =
    table.shape === "round"
      ? { borderRadius: table.w / 2 }
      : table.shape === "rect"
        ? { borderRadius: 16 }
        : { borderRadius: 8 };

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.table,
        {
          width: table.w,
          height: table.h,
          left: table.x,
          top: table.y,
        },
        shapeStyle,
        isSelected && styles.tableSelected,
      ]}
    >
      <View
        style={[
          styles.statusIndicator,
          { backgroundColor: STATUS_COLORS[status] },
        ]}
      />
      <Text style={styles.tableText}>{table.number ?? table.tableId}</Text>
    </Pressable>
  );
}

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: C.background,
      padding: 16,
    },
    stateScreen: {
      flex: 1,
      backgroundColor: C.background,
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
      padding: 16,
    },
    stateTitle: {
      color: C.text,
      fontSize: 16,
      fontWeight: "600",
    },
    retryBtn: {
      backgroundColor: C.brand,
      borderRadius: 10,
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    retryBtnText: {
      color: C.brandTextButton,
      fontWeight: "700",
    },
    floorRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 12,
    },
    floorPill: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: C.muted,
    },
    floorPillActive: {
      backgroundColor: C.brand,
    },
    floorPillText: {
      fontWeight: "600",
      color: C.subtext,
    },
    floorPillTextActive: {
      color: C.brandTextButton,
    },
    canvas: {
      flex: 1,
      backgroundColor: C.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: C.border,
      position: "relative",
    },
    table: {
      position: "absolute",
      backgroundColor: "#c4c4c4",
      borderWidth: 2,
      borderColor: "#a7a7a7",
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    tableSelected: {
      borderWidth: 3,
      borderColor: C.brand,
    },
    tableText: {
      fontWeight: "800",
      fontSize: 18,
      color: C.text,
    },
    statusIndicator: {
      position: "absolute",
      width: 14,
      height: 14,
      borderRadius: 999,
      top: 8,
      left: 8,
      borderWidth: 2,
      borderColor: "#FFFFFF",
    },
    panelOverlay: {
      ...StyleSheet.absoluteFillObject,
    },
    panelBackdrop: {
      ...StyleSheet.absoluteFillObject,
    },
    panelBackdropTint: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "#111827",
    },
    panelSheet: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      width: PANEL_WIDTH,
    },
  });


