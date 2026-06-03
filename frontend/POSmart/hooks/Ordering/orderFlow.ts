import { Order, OrderItem, OrderItemOptions, OrderPOST, OrderPUT, OrderStatus } from "@/Interfaces/intefaces"
import { useNavigationPath } from "@/lib/navigationContext";
import { addOrder, holdOrder } from "@/queries/Orders";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useEffect, useState } from "react"
import uuid from 'react-native-uuid'
import { getOrders } from "@/queries/Orders";
import { useUpdateOrder } from './useUpdateOrder';
import { useCreateOrder } from './useCreateOrder';
import { calculateTotal, findMatchingItem, mergeItems } from "@/util/orderUtils";



export default function useOrderFlow() {

  const getShiftStartTime = (now: Date = new Date()): Date => {
    const shiftStart = new Date(now);
    shiftStart.setHours(7, 0, 0, 0); // Set to 7:00:00 AM

    // If current time is before 7am, go back to previous day's 7am
    if (now.getHours() < 7) {
      shiftStart.setDate(shiftStart.getDate() - 1);
    }

    return shiftStart;
  };

  const { orders: ordersArray } = getOrders(getShiftStartTime())
  const [activeOrder, setActiveOrder] = useState<number | null>(null);
  const [orders, setOrders] = useState<Record<number, Order>>({})
  const [total, setTotal] = useState<number>(0)
  const [subtotal, setSubtotal] = useState<number>(0)
  const [tax, setTax] = useState<number>(0)
  const { setSelectedPath } = useNavigationPath()
  const [error, setError] = useState<string>("")
  const [response, setResponse] = useState<Order>()
  const [updResponse, setUpdResponse] = useState<boolean>()

  useEffect(() => {
    if (ordersArray && ordersArray.length > 0) {
      const ordersRecord = ordersArray.reduce((acc, order, index) => {
        acc[index + 1] = order; // Use incrementing number starting from 1
        return acc;
      }, {} as Record<number, Order>);
      setOrders(ordersRecord);
    }
  }, [ordersArray]);

  const { mutateAsync: createOrderMutation } = useCreateOrder(
    (response) => {
      setError('')
      setResponse(response)
    },
    (error) => {
      setError(error.message)
    }
  )

  const updateOrderMutation = useUpdateOrder(
    () => setUpdResponse(true),
    () => setUpdResponse(false)
  )

  /**
   * Creates a new order
   */
  const createOrder = async (order: OrderPOST) => {
    const newOrder = await createOrderMutation(order) // creates new, blank, order
    setOrders(prev => {

      const keys = Object.keys(prev).map(Number);

      const nextKey = keys.length === 0
        ? 1
        : Math.max(...keys) + 1;

      setActiveOrder(nextKey);

      return {
        ...prev,
        [nextKey]: newOrder,
      };
    });
  };



  const createTempId = () => {
    return uuid.v4() + "-temp"
  }

  /**
   * Adds an item to an order, merges item into another item if it already exists
   * @param item item to be added
   */
  const addOrderItem = (item: OrderItem) => {
    setOrders(prev => {
      if (!activeOrder) throw Error("No active order");

      const order = prev[activeOrder];
      if (!order) throw Error("Order not found");

      let updatedItems = [...order.items];

      const existingIndex = findMatchingItem(updatedItems, item)

      // merge the items
      if (existingIndex !== -1) {
        updatedItems = mergeItems(existingIndex, updatedItems, item)
      } else { // else create the unique item
        updatedItems.push({
          ...item,
        });
      }

      const updatedOrder = {
        ...order,
        items: updatedItems,
      };

      const totals = calculateTotal(updatedOrder);
      setTotal(totals.total);
      setSubtotal(totals.subtotal)
      setTax(totals.tax)
      return {
        ...prev,
        [activeOrder]: {
          ...updatedOrder,
          ...totals,
        },
      };
    });
  };

  /**
   * Updates order to have any of these new things
   * @param quantity updates amonut
   * @param totalPrice updates price
   * @param orderOptions updates options in order
   * @param item item being updated
   */
  const updateOrderItem = (quantity: number, totalPrice: number, orderOptions: OrderItemOptions[], item: OrderItem) => {
    if (!activeOrder) throw Error("No order available");

    const order = orders[activeOrder];
    if (!order) throw Error("Active order does not exist");

    const updatedItem: OrderItem = {
      ...item,
      options: orderOptions,
      quantity,
      totalPrice,
    };

    // creates a list of the items in the order with the updated item
    let updatedItems = order.items.map(i =>
      i.id === updatedItem.id
        ? updatedItem
        : i
    );

    // if the item matches another item from the order, grab the other items index
    const existingIndex = findMatchingItem(updatedItems, updatedItem);

    // if another matching item exists, merge it
    if (existingIndex !== -1) {
      // before merging, remove the old item from the order
      updatedItems = updatedItems.filter(i => i.id !== updatedItem.id);
      updatedItems = mergeItems(existingIndex, updatedItems, updatedItem);
    }

    const updated = { ...order, items: updatedItems };

    setOrders(prev => {
      const totals = calculateTotal(updated);
      setTotal(totals.total);
      setSubtotal(totals.subtotal)
      setTax(totals.tax)
      return {
        ...prev,
        [activeOrder]: {
          ...updated,
          ...totals,
        },
      };
    });
  };

  /**
   * removes item from order
   * @param index id of item
   */
  const removeOrderItem = (index: number | string) => {
    if (!activeOrder) throw Error("No order selected");

    const order = orders[activeOrder];
    if (!order) throw Error("Active order does not exist");

    const updated = {
      ...order,
      items: order.items.filter((item) => item.id !== index),
    };

    setOrders(prev => {
      const totals = calculateTotal(updated);
      setTotal(totals.total);
      setSubtotal(totals.subtotal)
      setTax(totals.tax)
      return {
        ...prev,
        [activeOrder]: {
          ...updated,
          ...totals,
        },
      };
    });
  };

  /**
   * Switch active order
   */
  const switchOrder = (orderNumber: number) => {
    if (orderNumber === 0) {
      setActiveOrder(0)
      setTotal(0)
      setSubtotal(0)
      setTax(0)
    } else {
      setActiveOrder(orderNumber);
      setTotal(orders[orderNumber].total)
      setSubtotal(orders[orderNumber].subtotal)
      setTax(orders[orderNumber].tax)
    }
  };

  /**
   * Delete an order
   */
  const deleteOrder = async (orderId: number | null) => {
    if (!orderId) throw Error("passed in null orderId")
    if (!(orderId in orders))
      throw Error(`No order with id: ${orderId}`);

    const curOrder = orders[orderId]

    const cancelledStatus: OrderPUT = {
      id: curOrder.id,
      status: 'CANCELLED'
    }

    await updateOrderMutation.mutateAsync({ order: cancelledStatus, status: 'CANCELLED' })

    setOrders(prev => {
      const updated = { ...prev };
      delete updated[orderId];
      return updated;
    });

    // in the future have this select the top order if one exists
    if (activeOrder === orderId) {
      setActiveOrder(null);
      setTotal(0)
      setTax(0)
      setSubtotal(0)
    }
  };



  const updateOrder = async (order: Order, status: OrderStatus) => {
    const itemsToAdd: OrderItem[] = order.items.filter((item) =>
      item.status === "OPEN"
    )
    const updOrder: OrderPUT = {
      id: order.id,
      status: status,
      total: order.total,
      subtotal: order.subtotal,
      tax: order.tax,
      tableId: order.tableId,
      paymentIntentId: order.paymentIntentId,
      serverId: order.serverId,
      items: itemsToAdd
    }
    try {
      if (!activeOrder) throw Error("No order selected");
      const updatedOrder = await updateOrderMutation.mutateAsync({ order: updOrder, status: status })
      setOrders(prev => ({
        ...prev,
        [activeOrder]: updatedOrder
      }))
      return true
    } catch (error) {
      console.log("error", error)
      return false
    }
  }


  const checkout = () => {
    // TODO: send order to backend and delete the current saved order
    setSelectedPath("/(tabs)/payment")
    router.push('/(tabs)/payment');
  };

  const getCurrentOrder = () => {
    if (activeOrder && orders && (activeOrder in orders))
      return orders[activeOrder]
    else
      throw Error(`No order with id: ${activeOrder}`)
  }

  return {
    activeOrder,
    switchOrder,
    orders,
    createOrder,
    updateOrder,
    addOrderItem,
    updateOrderItem,
    removeOrderItem,
    deleteOrder,
    calculateTotal,
    checkout,
    createTempId,
    total,
    getCurrentOrder,
    updResponse,
    subtotal,
    tax
  };
}
