import React, { act, useEffect, useMemo, useState } from "react";
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TextInput, Pressable } from "react-native";
import { light as C } from "@/theme/colors";
import { Alert } from "react-native";
import MenuSearchBar from "@/components/menu/MenuSearchBar";
import CategoryTabs from "@/components/menu/CategoryTabs";
import MenuItemCard from "@/components/menu/MenuItemCard";
import OrderPanel from "@/components/menu/OrderPanel";
import { useOrder } from "@/context/orderContext";
import { MenuCategory, MenuItem, MenuItemOption, MenuItemOptionGroup, OrderItem, OrderItemOptions, OrderPOST, Table } from "@/Interfaces/intefaces";
import ItemOptionsModal from "@/components/menu/ItemOptionsModal";
import { useAllItems } from "@/queries/items";

const NUM_COLUMNS = 4;
const CARD_GAP = 20;
const NEW_ORDER_LOADING_DELAY_MS = 500;
const NEW_ORDER_LOADING_CIRCLE_SIZE = 86;
const NEW_ORDER_LOADING_SPINNER_COLOR = "#D1D5DB";

const wait = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

type MenuItemWithPlaceholder = MenuItem & {
  _placeholder?: boolean;
};

export default function MenuScreen() {
  const { items, isLoading, categories, error } = useAllItems()
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<number>(0);
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [table, setTable] = useState<Table>()
  const [loadingAction, setLoadingAction] = useState<"create" | "hold" | "proceed" | null>(null);
  const { addOrderItem, updateOrderItem, activeOrder, orders, createTempId, createOrder, updateOrder, checkout } = useOrder();
  const [editSelection, setEditSelection] = useState<OrderItem>()
  const [noteModalVisible, setNoteModalVisible] = useState(false)
  const [noteText, setNoteText] = useState('')
  const [notePriceChange, setNotePriceChange] = useState('')
  const [pendingNoteItem, setPendingNoteItem] = useState<OrderItem | null>(null)
  const isActionLoading = loadingAction !== null;

  const handleCreateOrder = async () => {
    if (isActionLoading) return;

    setLoadingAction("create");
    const startedAt = Date.now();

    try {
      const newOrder: OrderPOST = {
        status: 'OPEN',
        createdAt: new Date(),
        total: 0,
        subtotal: 0,
        tax: 0,
        items: []
      };

      await createOrder(newOrder);

      setTable(undefined)

      const elapsed = Date.now() - startedAt;
      const remainingDelay = Math.max(0, NEW_ORDER_LOADING_DELAY_MS - elapsed);
      if (remainingDelay > 0) {
        await wait(remainingDelay);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleHoldOrder = async () => {
    if (isActionLoading) return;
    if (activeOrder === null || !orders[activeOrder]) return;

    setLoadingAction("hold");
    const startedAt = Date.now();

    try {
      const currentOrder = orders[activeOrder];
      console.log('Order: ', currentOrder)
      await updateOrder({ ...currentOrder, tableId: table?.id }, "PENDING");

      const elapsed = Date.now() - startedAt;
      const remainingDelay = Math.max(0, NEW_ORDER_LOADING_DELAY_MS - elapsed);
      if (remainingDelay > 0) {
        await wait(remainingDelay);
      }
    } finally {
      setLoadingAction(null);
    }
  };

  const handleProceed = async () => {
    if (isActionLoading) return;

    setLoadingAction("proceed");
    const startedAt = Date.now();

    try {
      const elapsed = Date.now() - startedAt;
      const remainingDelay = Math.max(0, NEW_ORDER_LOADING_DELAY_MS - elapsed);
      if (remainingDelay > 0) {
        await wait(remainingDelay);
      }
      checkout();
    } finally {
      setLoadingAction(null);
    }
  };

  // Filter items by category + search term
  const visibleItems: MenuItem[] = useMemo(() => {
    const term = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchCategory =
        category === 0 || item.categoryId === category;

      const matchSearch =
        term.length === 0 ||
        item.name.toLowerCase().includes(term);

      return matchCategory && matchSearch;
    });
  }, [search, category, items]);

  // Pad items so every row has exactly NUM_COLUMNS cards
  const paddedItems: MenuItemWithPlaceholder[] = useMemo(() => {
    const items: MenuItemWithPlaceholder[] = [...visibleItems];
    const remainder = items.length % NUM_COLUMNS;

    if (remainder !== 0) {
      const toAdd = NUM_COLUMNS - remainder;
      for (let i = 0; i < toAdd; i++) {
        items.push({
          id: i + 10000,
          name: "",
          price: 0,
          categoryId: 1,
          category: {
            id: 0,
            name: "",
            menuItems: []
          },
          description: "",
          _placeholder: true,
        });
      }
    }

    return items;
  }, [visibleItems]);

  if (error) {
    return (
      <View style={styles.screen}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorIcon}>⚠️</Text>
          <Text style={styles.errorTitle}>Stripe Account Required</Text>
          <Text style={styles.errorMessage}>
            Your restaurant needs a connected Stripe account to accept payments and view the menu.
            Please set up your Stripe account in Settings to continue.
          </Text>
        </View>
      </View>
    )
  }

  if (isLoading) {
    return (
      <View style={styles.screen}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={C.brand} />
          <Text style={styles.loadingText}>Loading menu...</Text>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.screen}>
      <View style={styles.workspace}>

        {/* LEFT: Search + categories + grid */}
        <View style={styles.mainColumn}>
          <MenuSearchBar value={search} onChangeText={setSearch} />
          <CategoryTabs selected={category} onChange={setCategory} categories={categories} />

          <FlatList
            data={paddedItems}
            keyExtractor={(item) => item.id.toString()}
            numColumns={NUM_COLUMNS}
            style={{ flex: 1, marginTop: 16 }}
            contentContainerStyle={styles.gridContent}
            columnWrapperStyle={styles.gridRow}
            renderItem={({ item }) => {
              if (item._placeholder) {
                // invisible slot to keep all real cards the same size
                return <View style={[styles.gridItem, { opacity: 0 }]} />;
              }

              return (
                <View style={styles.gridItem}>
                  <MenuItemCard
                    item={item}
                    onPress={() => {
                      if (!activeOrder) {
                        Alert.alert("No Active Order", "Tap 'New Order' before adding items.");
                        return;
                      }
                      setEditSelection(undefined)
                      setSelectedItem(item);
                      setOptionsVisible(true);
                    }}
                  />
                </View>
              );

            }}
          />


        </View>

        {/* item options popup window */}
        <ItemOptionsModal
          visible={optionsVisible}
          item={selectedItem}
          editMode={editSelection}
          optionGroups={selectedItem?.optionGroups}
          onClose={() => setOptionsVisible(false)}
          onConfirm={(payload) => {
            if (!activeOrder) {
              // This should never happen, but safe to guard.
              Alert.alert("No Active Order", "Start a new order first.");
              return;
            }

            const optionArray = Object.values(payload.selections).flat()

            // grabs price of all options combined
            let itemPrice = optionArray.reduce((sum, item) => {
              return sum + item.priceDelta
            }, 0)

            // sets it to 0 if there's no options
            if (!itemPrice)
              itemPrice = 0

            // converts MenuItemOption object to a OrderItemObject
            const convertOption = (opt: MenuItemOption): OrderItemOptions => ({
              MenuItemOptionId: opt.id,
              name: opt.name,
              priceChange: opt.priceDelta,
            });

            // Extract all selected options
            const allSelectedOptions: MenuItemOption[] = optionArray;

            // Convert for backend
            const orderItemOptions: OrderItemOptions[] = allSelectedOptions.map(convertOption);

            // creates OrderItem for the passed in Item
            if (editSelection && editSelection.menuItemId === payload.item.id) {
              updateOrderItem(payload.quantity, (itemPrice + payload.item.price), orderItemOptions, editSelection)
              setEditSelection(undefined)
            } else {
              const currentOrder = orders[activeOrder]
              addOrderItem({
                id: createTempId(),
                menuItemId: payload.item.id,
                orderId: currentOrder.id,
                status: 'OPEN',
                name: payload.item.name,
                basePrice: payload.item.price,
                totalPrice: (itemPrice + payload.item.price),
                quantity: payload.quantity,
                options: orderItemOptions
              });

              // creates side item if a side is selected
              if (payload.side) {
                addOrderItem({
                  id: createTempId(),
                  orderId: currentOrder.id,
                  menuItemId: payload.side?.id,
                  status: 'OPEN',
                  name: payload.side.name,
                  basePrice: payload.side.price,
                  totalPrice: payload.side.price,
                  quantity: payload.quantity,
                })
              }
            }
            setOptionsVisible(false);
          }}
        />

        {/* RIGHT: Order panel */}
        <View style={styles.sidePanel}>
          <OrderPanel
            onCreateOrder={handleCreateOrder}
            isCreatingOrder={loadingAction === "create"}
            onHoldOrder={handleHoldOrder}
            onProceed={handleProceed}
            isActionLoading={isActionLoading}
            editOrderItem={editSelection}
            setEditOrderItem={setEditSelection}
            setVisible={setOptionsVisible}
            setItem={setSelectedItem}
            setTable={setTable}
            table={table}
            items={items}
            onOpenNoteModal={(item: any) => {
              setPendingNoteItem(item)
              setNoteModalVisible(true)
            }}
          />
        </View>
      </View>
      {noteModalVisible && pendingNoteItem && (
        <View style={styles.backdrop}>
          <View style={styles.modal}>
            <Text style={styles.title}>Add Note</Text>
            <TextInput
              style={styles.input}
              placeholder="Note (e.g. no onions)"
              placeholderTextColor="#9ca3af"
              value={noteText}
              onChangeText={setNoteText}
              autoFocus
            />
            <TextInput
              style={styles.input}
              placeholder="Price change (e.g. 1.50 or -0.50)"
              placeholderTextColor="#9ca3af"
              value={notePriceChange}
              onChangeText={setNotePriceChange}
              keyboardType="decimal-pad"
            />
            <View style={styles.footer}>
              <Pressable
                style={styles.cancel}
                onPress={() => {
                  setNoteModalVisible(false)
                  setNoteText('')
                  setNotePriceChange('')
                  setPendingNoteItem(null)
                }}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.confirm}
                onPress={() => {
                  if (!noteText.trim()) return
                  const priceChange = parseFloat(notePriceChange) || 0
                  const noteOption = { MenuItemOptionId: -1, name: noteText.trim(), priceChange }
                  const updOptions = [...(pendingNoteItem.options ?? []), noteOption]
                  updateOrderItem(pendingNoteItem.quantity, pendingNoteItem.totalPrice + priceChange, updOptions, pendingNoteItem)
                  setNoteModalVisible(false)
                  setNoteText('')
                  setNotePriceChange('')
                  setPendingNoteItem(null)
                }}
              >
                <Text style={styles.confirmText}>Add</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}


const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.background,
  },
  workspace: {
    flex: 1,
    flexDirection: "row",
    paddingHorizontal: 0,    // space from left/right edges for the menu + order panel area
    paddingVertical: 0,
    gap: 16,           // space between main column and right side panel
  },
  mainColumn: {
    flex: 3,
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
  },
  sidePanel: {
    width: 300,
    backgroundColor: C.surface,
    borderRadius: 16,
    padding: 16,
    borderLeftWidth: 1,
    borderLeftColor: C.border,
  },
  gridContent: {
    paddingHorizontal: 5,  // space from left/right edges
    paddingBottom: 10,   // space at bottom of list
  },
  gridRow: {
    gap: CARD_GAP,          // space between cards in the same row
    marginBottom: CARD_GAP, // space between rows
  },
  gridItem: {
    width: 160,          // fixed width for each card
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  errorIcon: {
    fontSize: 48,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#111827',
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6B7280',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  modal: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    width: 380,
    gap: 12,
  },
  title: { fontSize: 18, fontWeight: '600', color: '#111827', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#111827',
    backgroundColor: '#f9fafb',
  },
  footer: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  cancel: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  cancelText: { color: '#6b7280', fontWeight: '500' },
  confirm: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: C.brand },
  confirmText: { color: C.brandTextButton, fontWeight: '600' },
});

