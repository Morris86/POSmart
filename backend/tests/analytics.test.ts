import request from "supertest";
import bcrypt from "bcrypt";
import { prisma } from "../prisma/prisma.config";
import { AnalyticsService } from "../src/services/AnalyticsService";
import { app } from "../src/index";

const analyticsService = new AnalyticsService();

describe("AnalyticsService tests", () => {
  let restaurantId: number;
  let categoryId: number;
  let burgerItemId: number;
  let friesItemId: number;
  let saladItemId: number;
  let optionId1: number;
  let optionId2: number;
  let orderIds: number[] = [];

  beforeAll(async () => {
    await prisma.$connect();

    const restaurant = await prisma.restaurant.create({
      data: { name: "Analytics Test Restaurant", address: "100 Analytics Ave" },
    });
    restaurantId = restaurant.id;

    const category = await prisma.menuCategory.create({
      data: { name: "Analytics Test Category", restaurantId },
    });
    categoryId = category.id;

    const burger = await prisma.menuItem.create({
      data: { name: "Analytics Burger", description: "Popular burger", price: 10, categoryId, restaurantId },
    });
    burgerItemId = burger.id;

    const fries = await prisma.menuItem.create({
      data: { name: "Analytics Fries", description: "Crispy fries", price: 5, categoryId, restaurantId },
    });
    friesItemId = fries.id;

    const salad = await prisma.menuItem.create({
      data: { name: "Analytics Salad", description: "Fresh salad", price: 8, categoryId, restaurantId },
    });
    saladItemId = salad.id;

    // Create options for combo tests
    const extraCheese = await prisma.menuItemOption.create({
      data: { name: "Extra Cheese", priceDelta: 1.50, restaurantId },
    });
    optionId1 = extraCheese.id;

    const bacon = await prisma.menuItemOption.create({
      data: { name: "Bacon", priceDelta: 2.00, restaurantId },
    });
    optionId2 = bacon.id;

    // Order 1: burger with Extra Cheese + Bacon (qty 1)
    const order1 = await prisma.order.create({
      data: {
        status: "PAID", subtotal: 13.50, tax: 1, total: 14.50,
        items: {
          create: [{
            menuItemId: burger.id, name: "Analytics Burger", basePrice: 10, quantity: 1, totalPrice: 13.50,
            options: {
              create: [
                { name: "Extra Cheese", priceChange: 1.50, menuItemOptionId: extraCheese.id },
                { name: "Bacon", priceChange: 2.00, menuItemOptionId: bacon.id },
              ],
            },
          }],
        },
      },
    });
    orderIds.push(order1.id);

    // Order 2: burger with Extra Cheese + Bacon (qty 2) + fries no options (qty 2)
    const order2 = await prisma.order.create({
      data: {
        status: "PAID", subtotal: 37, tax: 3.70, total: 40.70,
        items: {
          create: [
            {
              menuItemId: burger.id, name: "Analytics Burger", basePrice: 10, quantity: 2, totalPrice: 27,
              options: {
                create: [
                  { name: "Extra Cheese", priceChange: 1.50, menuItemOptionId: extraCheese.id },
                  { name: "Bacon", priceChange: 2.00, menuItemOptionId: bacon.id },
                ],
              },
            },
            { menuItemId: fries.id, name: "Analytics Fries", basePrice: 5, quantity: 2, totalPrice: 10 },
          ],
        },
      },
    });
    orderIds.push(order2.id);

    // Order 3: burger with Extra Cheese only (qty 1)
    const order3 = await prisma.order.create({
      data: {
        status: "OPEN", subtotal: 11.50, tax: 1, total: 12.50,
        items: {
          create: [{
            menuItemId: burger.id, name: "Analytics Burger", basePrice: 10, quantity: 1, totalPrice: 11.50,
            options: {
              create: [
                { name: "Extra Cheese", priceChange: 1.50, menuItemOptionId: extraCheese.id },
              ],
            },
          }],
        },
      },
    });
    orderIds.push(order3.id);
  });

  afterAll(async () => {
    for (const oid of orderIds) {
      await prisma.orderItemOption.deleteMany({ where: { orderItem: { orderId: oid } } }).catch(() => {});
      await prisma.orderItem.deleteMany({ where: { orderId: oid } }).catch(() => {});
      await prisma.order.delete({ where: { id: oid } }).catch(() => {});
    }
    if (burgerItemId) await prisma.menuItem.delete({ where: { id: burgerItemId } }).catch(() => {});
    if (friesItemId) await prisma.menuItem.delete({ where: { id: friesItemId } }).catch(() => {});
    if (saladItemId) await prisma.menuItem.delete({ where: { id: saladItemId } }).catch(() => {});
    if (optionId1) await prisma.menuItemOption.delete({ where: { id: optionId1 } }).catch(() => {});
    if (optionId2) await prisma.menuItemOption.delete({ where: { id: optionId2 } }).catch(() => {});
    if (categoryId) await prisma.menuCategory.delete({ where: { id: categoryId } }).catch(() => {});
    if (restaurantId) await prisma.restaurant.delete({ where: { id: restaurantId } }).catch(() => {});
    await prisma.$disconnect();
  });

  describe("getMenuItemsByPopularity", () => {
    test("Returns all menu items for the restaurant", async () => {
      const items = await analyticsService.getMenuItemsByPopularity(restaurantId);
      const names = items.map((i) => i.name);

      expect(items.length).toBe(3);
      expect(names).toContain("Analytics Burger");
      expect(names).toContain("Analytics Fries");
      expect(names).toContain("Analytics Salad");
    });

    test("Items are ordered by order count descending", async () => {
      const items = await analyticsService.getMenuItemsByPopularity(restaurantId);

      // burger has 3 order items, fries has 1, salad has 0
      expect(items[0].name).toBe("Analytics Burger");
      expect(items[items.length - 1].name).toBe("Analytics Salad");
    });

    test("Each item includes orderItems with quantity", async () => {
      const items = await analyticsService.getMenuItemsByPopularity(restaurantId);
      const burger = items.find((i) => i.name === "Analytics Burger")!;

      expect(burger.orderItems).toBeDefined();
      expect(Array.isArray(burger.orderItems)).toBe(true);
      expect(burger.orderItems.length).toBe(3);
      burger.orderItems.forEach((oi) => {
        expect(oi).toHaveProperty("quantity");
      });
    });

    test("Includes category information", async () => {
      const items = await analyticsService.getMenuItemsByPopularity(restaurantId);

      items.forEach((item) => {
        expect(item.category).toBeDefined();
        expect(item.category!.name).toBe("Analytics Test Category");
      });
    });

    test("Returns empty array for restaurant with no menu items", async () => {
      const emptyRestaurant = await prisma.restaurant.create({
        data: { name: "Empty Analytics Restaurant", address: "Nowhere" },
      });

      const items = await analyticsService.getMenuItemsByPopularity(emptyRestaurant.id);
      expect(items).toEqual([]);

      await prisma.restaurant.delete({ where: { id: emptyRestaurant.id } });
    });

    test("Does not return items from other restaurants", async () => {
      const otherRestaurant = await prisma.restaurant.create({
        data: { name: "Other Analytics Restaurant", address: "Other St" },
      });
      const otherCategory = await prisma.menuCategory.create({
        data: { name: "Other Category", restaurantId: otherRestaurant.id },
      });
      const otherItem = await prisma.menuItem.create({
        data: { name: "Other Item", description: "Not ours", price: 7, categoryId: otherCategory.id, restaurantId: otherRestaurant.id },
      });

      const items = await analyticsService.getMenuItemsByPopularity(restaurantId);
      const names = items.map((i) => i.name);
      expect(names).not.toContain("Other Item");

      // Cleanup
      await prisma.menuItem.delete({ where: { id: otherItem.id } });
      await prisma.menuCategory.delete({ where: { id: otherCategory.id } });
      await prisma.restaurant.delete({ where: { id: otherRestaurant.id } });
    });
  });

  describe("getPopularOptionCombinations", () => {
    test("Returns order items scoped to the restaurant", async () => {
      const items = await analyticsService.getPopularOptionCombinations(restaurantId);

      // 3 burger order items + 1 fries order item = 4 total
      expect(items.length).toBe(4);
      const menuItemNames = items.map((i) => i.menuItem.name);
      expect(menuItemNames).toContain("Analytics Burger");
      expect(menuItemNames).toContain("Analytics Fries");
    });

    test("Each order item includes its options sorted by name", async () => {
      const items = await analyticsService.getPopularOptionCombinations(restaurantId);
      const burgerWithTwoOptions = items.find(
        (i) => i.menuItem.name === "Analytics Burger" && i.options.length === 2
      )!;

      expect(burgerWithTwoOptions).toBeDefined();
      // Should be sorted alphabetically: Bacon, Extra Cheese
      expect(burgerWithTwoOptions.options[0].name).toBe("Bacon");
      expect(burgerWithTwoOptions.options[1].name).toBe("Extra Cheese");
    });

    test("Returns empty array for restaurant with no orders", async () => {
      const emptyRestaurant = await prisma.restaurant.create({
        data: { name: "Empty Combo Restaurant", address: "Nowhere" },
      });

      const items = await analyticsService.getPopularOptionCombinations(emptyRestaurant.id);
      expect(items).toEqual([]);

      await prisma.restaurant.delete({ where: { id: emptyRestaurant.id } });
    });

    test("Does not return order items from other restaurants", async () => {
      const otherRestaurant = await prisma.restaurant.create({
        data: { name: "Other Combo Restaurant", address: "Other St" },
      });
      const otherCategory = await prisma.menuCategory.create({
        data: { name: "Other Combo Category", restaurantId: otherRestaurant.id },
      });
      const otherItem = await prisma.menuItem.create({
        data: { name: "Other Combo Item", description: "Not ours", price: 7, categoryId: otherCategory.id, restaurantId: otherRestaurant.id },
      });
      const otherOrder = await prisma.order.create({
        data: {
          status: "PAID", subtotal: 7, tax: 0.70, total: 7.70,
          items: { create: [{ menuItemId: otherItem.id, name: "Other Combo Item", basePrice: 7, quantity: 1, totalPrice: 7 }] },
        },
      });

      const items = await analyticsService.getPopularOptionCombinations(restaurantId);
      const menuItemIds = items.map((i) => i.menuItemId);
      expect(menuItemIds).not.toContain(otherItem.id);

      // Cleanup
      await prisma.orderItem.deleteMany({ where: { orderId: otherOrder.id } });
      await prisma.order.delete({ where: { id: otherOrder.id } });
      await prisma.menuItem.delete({ where: { id: otherItem.id } });
      await prisma.menuCategory.delete({ where: { id: otherCategory.id } });
      await prisma.restaurant.delete({ where: { id: otherRestaurant.id } });
    });
  });
});

// ============================================
// ANALYTICS CONTROLLER TESTS
// ============================================

describe("Analytics controller tests", () => {
  let testRestaurantId: number;
  let testCategoryId: number;
  let testMenuItemId: number;
  let testOptionId: number;
  let testUserId: number;
  let ownerToken: string;
  let orderIds: number[] = [];

  beforeAll(async () => {
    await prisma.$connect();

    const restaurant = await prisma.restaurant.create({
      data: { name: "Analytics Controller Test Restaurant", address: "200 Controller Ave" },
    });
    testRestaurantId = restaurant.id;

    const user = await prisma.user.create({
      data: {
        name: "Analytics Test Owner",
        username: "analytics_ctrl_owner_test",
        password: await bcrypt.hash("1234", 10),
        role: "OWNER",
        restaurantId: restaurant.id,
      },
    });
    testUserId = user.id;

    const loginRes = await request(app).post("/user/login").send({
      username: "analytics_ctrl_owner_test",
      password: "1234",
    });
    ownerToken = loginRes.body.token;

    const category = await prisma.menuCategory.create({
      data: { name: "Analytics Ctrl Category", restaurantId: restaurant.id },
    });
    testCategoryId = category.id;

    const menuItem = await prisma.menuItem.create({
      data: {
        name: "Ctrl Test Burger",
        description: "For controller test",
        price: 12.50,
        categoryId: category.id,
        restaurantId: restaurant.id,
      },
    });
    testMenuItemId = menuItem.id;

    const option = await prisma.menuItemOption.create({
      data: { name: "Ctrl Extra Cheese", priceDelta: 1.50, restaurantId: restaurant.id },
    });
    testOptionId = option.id;

    // Order 1: burger with no options (qty 3)
    const order1 = await prisma.order.create({
      data: {
        status: "PAID", subtotal: 12.50, tax: 1.25, total: 13.75,
        items: { create: [{ menuItemId: menuItem.id, name: "Ctrl Test Burger", basePrice: 12.50, quantity: 3, totalPrice: 37.50 }] },
      },
    });
    orderIds.push(order1.id);

    // Order 2: burger with Extra Cheese (qty 2)
    const order2 = await prisma.order.create({
      data: {
        status: "PAID", subtotal: 14, tax: 1.40, total: 15.40,
        items: {
          create: [{
            menuItemId: menuItem.id, name: "Ctrl Test Burger", basePrice: 12.50, quantity: 2, totalPrice: 28,
            options: { create: [{ name: "Ctrl Extra Cheese", priceChange: 1.50, menuItemOptionId: option.id }] },
          }],
        },
      },
    });
    orderIds.push(order2.id);
  });

  afterAll(async () => {
    for (const oid of orderIds) {
      await prisma.orderItemOption.deleteMany({ where: { orderItem: { orderId: oid } } }).catch(() => {});
      await prisma.orderItem.deleteMany({ where: { orderId: oid } }).catch(() => {});
      await prisma.order.delete({ where: { id: oid } }).catch(() => {});
    }
    if (testMenuItemId) await prisma.menuItem.delete({ where: { id: testMenuItemId } }).catch(() => {});
    if (testOptionId) await prisma.menuItemOption.delete({ where: { id: testOptionId } }).catch(() => {});
    if (testCategoryId) await prisma.menuCategory.delete({ where: { id: testCategoryId } }).catch(() => {});
    if (testUserId) await prisma.user.delete({ where: { id: testUserId } }).catch(() => {});
    if (testRestaurantId) await prisma.restaurant.delete({ where: { id: testRestaurantId } }).catch(() => {});
    await prisma.$disconnect();
  });

  describe("GET /analytics/options/combinations", () => {
    it("returns 401 without auth token", async () => {
      const res = await request(app)
        .get("/analytics/options/combinations")
        .set("restaurantid", String(testRestaurantId));

      expect(res.status).toBe(401);
    });

    it("returns 400 without restaurantid header", async () => {
      const res = await request(app)
        .get("/analytics/options/combinations")
        .set("authorization", ownerToken);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("MissingRestaurantId");
    });

    it("returns 200 with grouped option combinations", async () => {
      const res = await request(app)
        .get("/analytics/options/combinations")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", ownerToken);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(1);
      expect(res.body[0].menuItemName).toBe("Ctrl Test Burger");
    });

    it("groups option combinations and counts by quantity", async () => {
      const res = await request(app)
        .get("/analytics/options/combinations")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", ownerToken);

      expect(res.status).toBe(200);
      const burger = res.body[0];
      expect(burger.combinations.length).toBe(2);

      // No options combo: qty 3
      const noOpts = burger.combinations.find((c: any) => c.options.length === 0);
      expect(noOpts).toBeDefined();
      expect(noOpts.count).toBe(3);

      // Extra Cheese combo: qty 2
      const cheesCombo = burger.combinations.find((c: any) =>
        c.options.length === 1 && c.options[0] === "Ctrl Extra Cheese"
      );
      expect(cheesCombo).toBeDefined();
      expect(cheesCombo.count).toBe(2);
    });

    it("sorts combinations by count descending within each item", async () => {
      const res = await request(app)
        .get("/analytics/options/combinations")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", ownerToken);

      expect(res.status).toBe(200);
      const burger = res.body[0];
      expect(burger.combinations[0].count).toBeGreaterThanOrEqual(burger.combinations[1].count);
    });

    it("returns totalOrdered summing all quantities", async () => {
      const res = await request(app)
        .get("/analytics/options/combinations")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", ownerToken);

      expect(res.status).toBe(200);
      expect(res.body[0].totalOrdered).toBe(5);
    });

    it("returns empty array for restaurant with no orders", async () => {
      const emptyRestaurant = await prisma.restaurant.create({
        data: { name: "Empty Combo Ctrl Restaurant", address: "Nowhere" },
      });

      const res = await request(app)
        .get("/analytics/options/combinations")
        .set("restaurantid", String(emptyRestaurant.id))
        .set("authorization", ownerToken);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);

      await prisma.restaurant.delete({ where: { id: emptyRestaurant.id } });
    });
  });

  describe("GET /analytics/items/popularity", () => {
    it("returns 401 without auth token", async () => {
      const res = await request(app)
        .get("/analytics/items/popularity")
        .set("restaurantid", String(testRestaurantId));

      expect(res.status).toBe(401);
    });

    it("returns 400 without restaurantid header", async () => {
      const res = await request(app)
        .get("/analytics/items/popularity")
        .set("authorization", ownerToken);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("MissingRestaurantId");
    });

    it("returns 200 with items sorted by popularity", async () => {
      const res = await request(app)
        .get("/analytics/items/popularity")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", ownerToken);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBe(1);
      expect(res.body[0].name).toBe("Ctrl Test Burger");
    });

    it("returns timesOrdered field computed from order item quantities", async () => {
      const res = await request(app)
        .get("/analytics/items/popularity")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", ownerToken);

      expect(res.status).toBe(200);
      const burger = res.body.find((i: any) => i.name === "Ctrl Test Burger");
      expect(burger).toBeDefined();
      expect(burger.timesOrdered).toBe(5);
    });

    it("includes category in response", async () => {
      const res = await request(app)
        .get("/analytics/items/popularity")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", ownerToken);

      expect(res.status).toBe(200);
      expect(res.body[0].category).toBeDefined();
      expect(res.body[0].category.name).toBe("Analytics Ctrl Category");
    });

    it("returns item fields without leaking raw orderItems", async () => {
      const res = await request(app)
        .get("/analytics/items/popularity")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", ownerToken);

      expect(res.status).toBe(200);
      const item = res.body[0];
      expect(item).toHaveProperty("id");
      expect(item).toHaveProperty("name");
      expect(item).toHaveProperty("description");
      expect(item).toHaveProperty("price");
      expect(item).toHaveProperty("isActive");
      expect(item).toHaveProperty("timesOrdered");
      expect(item).not.toHaveProperty("orderItems");
    });

    it("returns empty array for restaurant with no menu items", async () => {
      const emptyRestaurant = await prisma.restaurant.create({
        data: { name: "Empty Ctrl Restaurant", address: "Nowhere" },
      });

      const res = await request(app)
        .get("/analytics/items/popularity")
        .set("restaurantid", String(emptyRestaurant.id))
        .set("authorization", ownerToken);

      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);

      await prisma.restaurant.delete({ where: { id: emptyRestaurant.id } });
    });
  });
});
