import { Order, OrderItem, OrderPOST, OrderStatus } from "@/Interfaces/intefaces";
import { calculateTotal, findMatchingItem, mergeItems } from "@/util/orderUtils";

describe("Order Calculations", () => {
  test("should calculate correct total with tax", () => {
    const mockOrder: OrderPOST = {
      status: "OPEN",
      createdAt: new Date(),
      total: 0,
      subtotal: 0,
      tax: 0,
      items: [
        {
          id: 1,
          status: "OPEN",
          orderId: 1,
          menuItemId: 1,
          name: "Burger",
          basePrice: 10,
          totalPrice: 10,
          quantity: 1,
        },
      ],
    };

    const result = calculateTotal(mockOrder);
    expect(result.subtotal).toBe(10);
    expect(result.total).toBeCloseTo(10 * 1.0925, 2);
    expect(result.tax).toBeCloseTo(10 * 0.0925, 2);
  });

  test("should calculate correct total with multiple items", () => {
    const mockOrder: OrderPOST = {
      status: "OPEN",
      createdAt: new Date(),
      total: 0,
      subtotal: 0,
      tax: 0,
      items: [
        {
          id: 1,
          status: "OPEN",
          orderId: 1,
          menuItemId: 1,
          name: "Burger",
          basePrice: 10,
          totalPrice: 10,
          quantity: 2,
        },
        {
          id: 2,
          status: "OPEN",
          orderId: 1,
          menuItemId: 2,
          name: "Fries",
          basePrice: 5,
          totalPrice: 5,
          quantity: 1,
        },
      ],
    };

    const result = calculateTotal(mockOrder);
    expect(result.subtotal).toBe(25); // (10 * 2) + 5
    expect(result.total).toBeCloseTo(25 * 1.0925, 2);
  });

  test("should handle empty order items", () => {
    const mockOrder: OrderPOST = {
      status: "OPEN",
      createdAt: new Date(),
      total: 0,
      subtotal: 0,
      tax: 0,
      items: [],
    };

    const result = calculateTotal(mockOrder);
    expect(result.subtotal).toBe(0);
    expect(result.total).toBe(0);
    expect(result.tax).toBe(0);
  });
});

describe("Order Item Matching", () => {
  test("should find matching item with same menu item id and options", () => {
    const items: OrderItem[] = [
      {
        id: 1,
        status: "OPEN",
        orderId: 1,
        menuItemId: 1,
        name: "Burger",
        basePrice: 10,
        totalPrice: 10,
        quantity: 1,
        options: [{ MenuItemOptionId: 1, name: "Extra cheese", priceChange: 1.5 }],
      },
    ];

    const newItem: OrderItem = {
      id: 2,
      status: "OPEN",
      orderId: 1,
      menuItemId: 1,
      name: "Burger",
      basePrice: 10,
      totalPrice: 10,
      quantity: 1,
      options: [{ MenuItemOptionId: 1, name: "Extra cheese", priceChange: 1.5 }],
    };

    const matchIndex = findMatchingItem(items, newItem);
    expect(matchIndex).toBe(0);
  });

  test("should not find match for different menu item ids", () => {
    const items: OrderItem[] = [
      {
        id: 1,
        status: "OPEN",
        orderId: 1,
        menuItemId: 1,
        name: "Burger",
        basePrice: 10,
        totalPrice: 10,
        quantity: 1,
      },
    ];

    const newItem: OrderItem = {
      id: 2,
      status: "OPEN",
      orderId: 1,
      menuItemId: 2,
      name: "Fries",
      basePrice: 5,
      totalPrice: 5,
      quantity: 1,
    };

    const matchIndex = findMatchingItem(items, newItem);
    expect(matchIndex).toBe(-1);
  });

  test("should not find match for different options", () => {
    const items: OrderItem[] = [
      {
        id: 1,
        status: "OPEN",
        orderId: 1,
        menuItemId: 1,
        name: "Burger",
        basePrice: 10,
        totalPrice: 10,
        quantity: 1,
        options: [{ MenuItemOptionId: 1, name: "Extra cheese", priceChange: 1.5 }],
      },
    ];

    const newItem: OrderItem = {
      id: 2,
      status: "OPEN",
      orderId: 1,
      menuItemId: 1,
      name: "Burger",
      basePrice: 10,
      totalPrice: 10,
      quantity: 1,
      options: [{ MenuItemOptionId: 2, name: "No onions", priceChange: 0 }],
    };

    const matchIndex = findMatchingItem(items, newItem);
    expect(matchIndex).toBe(-1);
  });

  test("should not match if same item id", () => {
    const items: OrderItem[] = [
      {
        id: 1,
        status: "OPEN",
        orderId: 1,
        menuItemId: 1,
        name: "Burger",
        basePrice: 10,
        totalPrice: 10,
        quantity: 1,
      },
    ];

    const newItem: OrderItem = {
      id: 1, // Same ID
      status: "OPEN",
      orderId: 1,
      menuItemId: 1,
      name: "Burger",
      basePrice: 10,
      totalPrice: 10,
      quantity: 1,
    };

    const matchIndex = findMatchingItem(items, newItem);
    expect(matchIndex).toBe(-1);
  });
});

describe("Order Status Types", () => {
  test("should accept valid order statuses", () => {
    const validStatuses: OrderStatus[] = ["OPEN", "PENDING", "PAID", "CANCELLED"];
    validStatuses.forEach(status => {
      expect(["OPEN", "PENDING", "PAID", "CANCELLED"]).toContain(status);
    });
  });
});
