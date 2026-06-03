import React, { useMemo, useRef, useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  PanResponder,
  LayoutChangeEvent,
  TextInput,
  Animated,
} from "react-native";
import { ThemeColors, useTheme } from "@/theme/colors";
import { useTableLayout } from "@/context/tableLayoutContext";
import { TableLayoutNode, TableShape } from "@/Interfaces/tables";

export default function TableLayoutScreen() {
  const C = useTheme();
  const styles = useMemo(() => createStyles(C), [C]);
  const {
    pendingLayout,  // change from layout
    selectedFloorId,
    setSelectedFloorId,
    addTable,
    updateTable,
    deleteTable,
    setTableShape,
    bumpTableSize,
    setCanvasSize,
    addFloor,
    deleteFloor,
    hasUnsavedChanges,
    isSavingLayout,
    saveLayout,
  } = useTableLayout() as any;

  const floor = useMemo(
    () => pendingLayout.floors.find((f: any) => f.id === selectedFloorId),
    [pendingLayout, selectedFloorId]
  );

  const hasUnnumberedTables = useMemo(() => {
    return pendingLayout.floors.some((f: any) =>
      f.tables.some((t: any) => !t.number)
    )
  }, [pendingLayout])

  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  const selectedTable =
    floor?.tables.find((t: any) => t.tableId === selectedTableId) ?? null;

  const [tableNumberInput, setTableNumberInput] = useState(
    selectedTable?.number?.toString() ?? ''
  )
  useEffect(() => {
    setTableNumberInput(selectedTable?.number?.toString() ?? '')
  }, [selectedTable?.tableId])

  // Floor edit popup
  const [showFloorPopup, setShowFloorPopup] = useState(false);

  if (!floor) return null;

  return (
    <View style={styles.screen}>
      {/* TOP BAR */}
      <View style={styles.topBar}>
        <View style={styles.leftTop}>
          {/* FLOOR PILLS */}
          <View style={styles.floorRow}>
            {pendingLayout.floors.map((f: any) => {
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
                    numberOfLines={1}
                  >
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* EDIT FLOORS BUTTON */}
          <Pressable
            onPress={() => setShowFloorPopup(true)}
            style={({ pressed }) => [
              styles.floorEditBtn,
              pressed && { opacity: 0.8 },
            ]}
            hitSlop={10}
          >
            <Text style={styles.floorEditIcon}>✎</Text>
          </Pressable>
        </View>

        {/* ADD TABLE (TOP RIGHT) */}
        <Pressable
          style={({ pressed }) => [styles.addTopBtn, pressed && { opacity: 0.85 }]}
          onPress={() => addTable(floor.id)}
        >
          <Text style={styles.addTopBtnText}>Add Table</Text>
        </Pressable>
      </View>

      {/* CANVAS */}
      <View
        style={styles.canvas}
        onLayout={(e: LayoutChangeEvent) => {
          const { width, height } = e.nativeEvent.layout;
          setCanvasSize(floor.id, { width, height });
        }}
      >
        {floor.tables.map((table: TableLayoutNode) => (
          <DraggableTable
            key={table.tableId}
            styles={styles}
            table={table}
            isSelected={selectedTableId === table.tableId}
            onSelect={() =>
              setSelectedTableId((prev) => {
                const next = prev === table.tableId ? null : table.tableId;
                console.log(
                  `[TableLayoutEditor] ${next === null ? "Deselected" : "Selected"} table`,
                  table.tableId
                );
                return next;
              })
            }
            onMove={(x, y) => updateTable(floor.id, table.tableId, { x, y })}
          />
        ))}
      </View>

      {/* BOTTOM EDIT BAR */}
      <View style={styles.bottomBar}>
        {!selectedTable ? (
          <View style={styles.bottomIdleRow}>
            <Text style={styles.bottomHint}>Tap a table to edit its size and shape.</Text>
            <Pressable
              style={[
                styles.saveLayoutBtn,
                (!hasUnsavedChanges || isSavingLayout || hasUnnumberedTables) && styles.saveLayoutBtnDisabled,
              ]}
              disabled={!hasUnsavedChanges || isSavingLayout || hasUnnumberedTables}
              onPress={saveLayout}
            >
              <Text style={styles.saveLayoutText}>
                {isSavingLayout ? "Saving..." : hasUnnumberedTables ? "All tables need a number" : "Save Layout"}
              </Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.bottomContent}>
            {/* Table number (editable) */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Table number</Text>
              <TextInput
                style={styles.tableNumberInput}
                value={tableNumberInput}
                keyboardType="number-pad"
                onChangeText={(text) => {
                  setTableNumberInput(text)
                  if (text === '') {
                    updateTable(floor.id, selectedTable.tableId, { number: undefined })
                    return
                  }
                  const next = Number.parseInt(text, 10)
                  if (!Number.isFinite(next) || next <= 0) return
                  updateTable(floor.id, selectedTable.tableId, { number: next })
                }}
              />
            </View>

            {/* Width controls */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Width</Text>
              <View style={styles.stepperRow}>
                <Pressable
                  style={styles.stepBtn}
                  onPress={() => bumpTableSize(floor.id, selectedTable.tableId, -20, 0)}
                >
                  <Text style={styles.stepBtnText}>−</Text>
                </Pressable>
                <Pressable
                  style={styles.stepBtn}
                  onPress={() => bumpTableSize(floor.id, selectedTable.tableId, 20, 0)}
                >
                  <Text style={styles.stepBtnText}>+</Text>
                </Pressable>
              </View>
            </View>

            {/* Height controls */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Height</Text>
              <View style={styles.stepperRow}>
                <Pressable
                  style={styles.stepBtn}
                  onPress={() => bumpTableSize(floor.id, selectedTable.tableId, 0, -20)}
                >
                  <Text style={styles.stepBtnText}>−</Text>
                </Pressable>
                <Pressable
                  style={styles.stepBtn}
                  onPress={() => bumpTableSize(floor.id, selectedTable.tableId, 0, 20)}
                >
                  <Text style={styles.stepBtnText}>+</Text>
                </Pressable>
              </View>
            </View>

            {/* Shape controls */}
            <View style={[styles.fieldBlock, { flex: 1.2 }]}>
              <Text style={styles.fieldLabel}>Shape</Text>
              <View style={styles.shapeRow}>
                {(["square", "rect", "round"] as TableShape[]).map((shape) => {
                  const active = selectedTable.shape === shape;
                  return (
                    <Pressable
                      key={shape}
                      style={[styles.shapeBtn, active && styles.shapeBtnActive]}
                      onPress={() => setTableShape(floor.id, selectedTable.tableId, shape)}
                    >
                      <Text style={[styles.shapeText, active && styles.shapeTextActive]}>
                        {shape}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Pressable
              style={[
                styles.saveLayoutBtn,
                (!hasUnsavedChanges || isSavingLayout) && styles.saveLayoutBtnDisabled,
              ]}
              disabled={!hasUnsavedChanges || isSavingLayout}
              onPress={saveLayout}
            >
              <Text style={styles.saveLayoutText}>
                {isSavingLayout ? "Saving..." : "Save Layout"}
              </Text>
            </Pressable>

            {/* Delete (far right) */}
            <Pressable
              style={styles.deleteBtn}
              onPress={() => {
                deleteTable(floor.id, selectedTable.tableId);
                setSelectedTableId(null);
              }}
            >
              <Text style={styles.deleteText}>Delete table</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* FLOOR POPUP */}
      {showFloorPopup && (
        <View style={styles.popupOverlay}>
          <Pressable style={styles.popupBackdrop} onPress={() => setShowFloorPopup(false)} />

          <View style={styles.popupCard}>
            <Text style={styles.popupTitle}>Edit floors</Text>

            <View style={styles.popupSection}>
              <Text style={styles.popupLabel}>Add a floor</Text>

              <Pressable
                style={styles.popupAddBtn}
                onPress={() => {
                  addFloor?.();
                  setShowFloorPopup(false);
                }}
              >
                <Text style={styles.popupAddText}>Add new floor</Text>
              </Pressable>
            </View>

            <View style={styles.popupSection}>
              <Text style={styles.popupLabel}>Existing floors</Text>

              {pendingLayout.floors.map((f: any) => (
                <View key={f.id} style={styles.floorItemRow}>
                  <Pressable
                    onPress={() => {
                      setSelectedFloorId(f.id);
                      setSelectedTableId(null);
                    }}
                    style={styles.floorItemLeft}
                  >
                    <Text style={styles.floorItemText}>{f.label}</Text>
                    {f.id === selectedFloorId && (
                      <Text style={styles.floorItemActive}>(current)</Text>
                    )}
                  </Pressable>

                  <Pressable
                    style={styles.floorDeleteBtn}
                    onPress={() => {
                      // Prevent deleting last floor
                      if (pendingLayout.floors.length <= 1) return;
                      deleteFloor?.(f.id);
                      if (f.id === selectedFloorId) {
                        const next = pendingLayout.floors.find((x: any) => x.id !== f.id);
                        if (next) setSelectedFloorId(next.id);
                        setSelectedTableId(null);
                      }
                    }}
                  >
                    <Text style={styles.floorDeleteText}>Delete</Text>
                  </Pressable>
                </View>
              ))}
            </View>

            <Pressable
              style={styles.popupCloseBtn}
              onPress={() => setShowFloorPopup(false)}
            >
              <Text style={styles.popupCloseText}>Close</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

/* Draggable Table */

function DraggableTable({
  styles,
  table,
  isSelected,
  onSelect,
  onMove,
}: {
  styles: ReturnType<typeof createStyles>;
  table: TableLayoutNode;
  isSelected: boolean;
  onSelect: () => void;
  onMove: (x: number, y: number) => void;
}) {
  const pan = useRef(new Animated.ValueXY({ x: table.x, y: table.y })).current;
  const draggingRef = useRef(false);
  const startRef = useRef({ x: table.x, y: table.y });

  // Keep Animated position in sync with state *when not dragging*
  useEffect(() => {
    if (!draggingRef.current) {
      pan.setValue({ x: table.x, y: table.y });
    }
  }, [table.x, table.y, pan]);

  const commitPosition = useCallback(
    (x: number, y: number) => {
      // Commit once (context will clamp)
      onMove(x, y);
    },
    [onMove]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,

        onPanResponderGrant: () => {
          draggingRef.current = true;

          // Use the animated value as the true "start" (avoids jumpiness)
          // @ts-ignore (RN internal access)
          const currentX = pan.x?._value ?? table.x;
          // @ts-ignore
          const currentY = pan.y?._value ?? table.y;

          startRef.current = { x: currentX, y: currentY };
          onSelect();
        },

        onPanResponderMove: (_, gesture) => {
          // Move instantly via Animated (no context updates = no lag)
          pan.setValue({
            x: startRef.current.x + gesture.dx,
            y: startRef.current.y + gesture.dy,
          });
        },

        onPanResponderRelease: (_, gesture) => {
          draggingRef.current = false;

          if (Math.abs(gesture.dx) < 1 && Math.abs(gesture.dy) < 1) {
            return;
          }

          const finalX = startRef.current.x + gesture.dx;
          const finalY = startRef.current.y + gesture.dy;

          commitPosition(finalX, finalY);
        },

        onPanResponderTerminate: (_, gesture) => {
          draggingRef.current = false;

          if (Math.abs(gesture.dx) < 1 && Math.abs(gesture.dy) < 1) {
            return;
          }

          const finalX = startRef.current.x + gesture.dx;
          const finalY = startRef.current.y + gesture.dy;

          commitPosition(finalX, finalY);
        },
      }),
    [commitPosition, onSelect, pan, table.x, table.y]
  );

  const shapeStyle =
    table.shape === "round"
      ? { borderRadius: Math.min(table.w, table.h) / 2 }
      : table.shape === "rect"
        ? { borderRadius: 16 }
        : { borderRadius: 10 };

  return (
    <Animated.View
      {...panResponder.panHandlers}
      style={[
        styles.table,
        { width: table.w, height: table.h },
        shapeStyle,
        isSelected && styles.tableSelected,
        {
          transform: [
            { translateX: pan.x },
            { translateY: pan.y },
          ],
        },
      ]}
    >
      <Text style={styles.tableText}>{table.number ?? ""}</Text>
    </Animated.View>
  );
}


/* Styles */

const createStyles = (C: ThemeColors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: C.background,
      padding: 16,
    },

    topBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },

    leftTop: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      flex: 1,
    },

    floorRow: {
      flexDirection: "row",
      gap: 12,
      flexWrap: "nowrap",
    },

    floorPill: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: C.muted,
      maxWidth: 160,
    },

    floorPillActive: {
      backgroundColor: C.brand,
    },

    floorPillText: {
      fontWeight: "700",
      color: C.subtext,
    },

    floorPillTextActive: {
      color: C.brandTextButton,
    },

    floorEditBtn: {
      width: 40,
      height: 40,
      borderRadius: 999,
      backgroundColor: C.muted,
      alignItems: "center",
      justifyContent: "center",
    },

    floorEditIcon: {
      fontSize: 18,
      fontWeight: "900",
      color: C.text,
    },

    addTopBtn: {
      backgroundColor: C.brand,
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: 12,
    },

    addTopBtnText: {
      color: C.brandTextButton,
      fontWeight: "800",
    },

    canvas: {
      flex: 1,
      backgroundColor: C.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: C.border,
      position: "relative",
      overflow: "hidden",
    },

    table: {
      position: "absolute",
      backgroundColor: "#c4c4c4",
      borderWidth: 2,
      borderColor: "#a7a7a7",
      alignItems: "center",
      justifyContent: "center",
    },

    tableSelected: {
      borderWidth: 3,
      borderColor: C.brand,
    },

    tableText: {
      fontWeight: "900",
      fontSize: 18,
      color: C.text,
    },

    bottomBar: {
      marginTop: 12,
      padding: 14,
      borderRadius: 16,
      backgroundColor: C.surface,
      borderWidth: 1,
      borderColor: C.border,
    },

    bottomHint: {
      color: C.subtext,
      fontWeight: "700",
    },

    bottomIdleRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    },

    bottomContent: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 18,
    },

    fieldBlock: {
      gap: 8,
    },

    fieldLabel: {
      fontSize: 12,
      fontWeight: "900",
      color: C.subtext,
    },

    tableNumberInput: {
      width: 140,
      height: 40,
      borderRadius: 12,
      backgroundColor: C.muted,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 12,
      fontWeight: "800",
      color: C.text,
    },

    stepperRow: {
      flexDirection: "row",
      gap: 10,
    },

    stepBtn: {
      width: 40,
      height: 40,
      borderRadius: 12,
      backgroundColor: C.muted,
      alignItems: "center",
      justifyContent: "center",
    },

    stepBtnText: {
      fontSize: 18,
      fontWeight: "900",
      color: C.text,
    },

    shapeRow: {
      flexDirection: "row",
      gap: 10,
      flexWrap: "nowrap",
    },

    shapeBtn: {
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 999,
      backgroundColor: C.muted,
    },

    shapeBtnActive: {
      backgroundColor: C.brand,
    },

    shapeText: {
      fontWeight: "900",
      color: C.subtext,
    },

    shapeTextActive: {
      color: C.brandTextButton,
    },

    deleteBtn: {
      backgroundColor: "#EF4444",
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },

    deleteText: {
      color: "#FFFFFF",
      fontWeight: "900",
    },

    saveLayoutBtn: {
      backgroundColor: C.brand,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
    },

    saveLayoutBtnDisabled: {
      opacity: 0.45,
    },

    saveLayoutText: {
      color: C.brandTextButton,
      fontWeight: "900",
    },

    /* Popup */
    popupOverlay: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      justifyContent: "flex-start",
      alignItems: "flex-start",
    },

    popupBackdrop: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: "rgba(0,0,0,0.15)",
    },

    popupCard: {
      marginTop: 80,
      marginLeft: 22,
      width: 380,
      borderRadius: 16,
      backgroundColor: C.surface,
      borderWidth: 1,
      borderColor: C.border,
      padding: 14,
    },

    popupTitle: {
      fontSize: 16,
      fontWeight: "900",
      color: C.text,
      marginBottom: 10,
    },

    popupSection: {
      marginTop: 10,
      gap: 10,
    },

    popupLabel: {
      fontSize: 12,
      fontWeight: "900",
      color: C.subtext,
    },

    popupRow: {
      flexDirection: "row",
      gap: 10,
      alignItems: "center",
    },

    popupInput: {
      flex: 1,
      height: 40,
      borderRadius: 12,
      backgroundColor: C.muted,
      borderWidth: 1,
      borderColor: C.border,
      paddingHorizontal: 12,
      fontWeight: "800",
      color: C.text,
    },

    popupAddBtn: {
      height: 40,
      paddingHorizontal: 14,
      borderRadius: 12,
      backgroundColor: C.brand,
      alignItems: "center",
      justifyContent: "center",
    },

    popupAddText: {
      color: C.brandTextButton,
      fontWeight: "900",
    },

    floorItemRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingVertical: 6,
    },

    floorItemLeft: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      flex: 1,
    },

    floorItemText: {
      fontWeight: "900",
      color: C.text,
    },

    floorItemActive: {
      fontWeight: "900",
      color: "#6B7280",
    },

    floorDeleteBtn: {
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: "#FEE2E2",
    },

    floorDeleteText: {
      fontWeight: "900",
      color: "#991B1B",
    },

    popupCloseBtn: {
      marginTop: 12,
      height: 40,
      borderRadius: 12,
      backgroundColor: C.muted,
      alignItems: "center",
      justifyContent: "center",
    },

    popupCloseText: {
      fontWeight: "900",
      color: C.text,
    },
  });
