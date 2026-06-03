import request from "supertest";
import bcrypt from 'bcrypt';
import { prisma } from "../prisma/prisma.config";
import { app } from "../src/index";

describe("Order related tests", () => {
  let restaurantId: number;
  let categoryId: number;
  let burgerId: number;
  let friesId: number;
  let chooseSideGroupId: number;
  let mediumFriesOptionId: number;
  let orderId: number;

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    // Clean up in reverse order of creation to avoid FK constraint errors

    if (orderId) {
      // Delete order options first (through OrderItemOption)
      console.log("delete")
      await prisma.orderItemOption.deleteMany({
        where: {
          orderItem: {
            orderId: orderId,
          },
        },
      });

      // Delete order items
      await prisma.orderItem.deleteMany({
        where: {
          orderId: orderId,
        },
      });

      // Delete the order
      await prisma.order.delete({
        where: { id: orderId },
      });
    }

    if (mediumFriesOptionId) {
      // Delete menu item option
      await prisma.menuItemOption.delete({
        where: { id: mediumFriesOptionId },
      });
    }

    if (chooseSideGroupId) {
      // Delete option group
      await prisma.menuItemOptionGroup.delete({
        where: { id: chooseSideGroupId },
      });
    }

    if (burgerId) {
      await prisma.menuItem.delete({
        where: { id: burgerId },
      });
    }

    if (friesId) {
      await prisma.menuItem.delete({
        where: { id: friesId },
      });
    }

    if (categoryId) {
      await prisma.menuCategory.delete({
        where: { id: categoryId },
      });
    }

    if (restaurantId) {
      await prisma.restaurant.delete({
        where: { id: restaurantId },
      });
    }

    await prisma.$disconnect();
  });

  test("Can create an order with items and options", async () => {
    // Create a restaurant first (or use existing)
    const restaurant = await prisma.restaurant.create({
      data: {
        name: "Test Restaurant",
        address: "123 Test St",
      },
    });
    restaurantId = restaurant.id;

    // Create a category
    const category = await prisma.menuCategory.create({
      data: {
        name: "Test Category",
        restaurantId: restaurant.id,
      },
    });
    categoryId = category.id;

    // Create menu items
    const burger = await prisma.menuItem.create({
      data: {
        name: "Burger",
        description: "Tasty burger",
        price: 10,
        categoryId: category.id,
        restaurantId: restaurant.id,
      },
    });
    burgerId = burger.id;

    const fries = await prisma.menuItem.create({
      data: {
        name: "Fries",
        description: "Crispy fries",
        price: 3,
        categoryId: category.id,
        restaurantId: restaurant.id,
      },
    });
    friesId = fries.id;

    // Create an option group "Choose a side"
    const chooseSideGroup = await prisma.menuItemOptionGroup.create({
      data: {
        name: "Choose a Side",
        required: true,
        multiple: false,
        restaurantId: restaurant.id,
        menuItems: {
          connect: [{ id: burger.id }],
        },
        containedItems: {
          connect: [{ id: fries.id }],
        },
      },
    });
    chooseSideGroupId = chooseSideGroup.id;

    // Create an option for fries size (medium)
    const mediumFriesOption = await prisma.menuItemOption.create({
      data: {
        name: "Medium",
        priceDelta: 1,
        restaurantId: restaurant.id,
        optionGroup: {
          connect: { id: chooseSideGroup.id },
        },
        menuItems: {
          connect: [{ id: fries.id }],
        },
      },
    });
    mediumFriesOptionId = mediumFriesOption.id;

    // Create an order
    const order = await prisma.order.create({
      data: {
        status: "OPEN",
        subtotal: 13,
        tax: 1.3,
        total: 14.3,
        items: {
          create: [
            {
              menuItemId: burger.id,
              name: burger.name,
              basePrice: burger.price,
              quantity: 1,
              totalPrice: burger.price,
            },
            {
              menuItemId: fries.id,
              name: fries.name,
              basePrice: fries.price,
              quantity: 1,
              totalPrice: fries.price + mediumFriesOption.priceDelta,
              options: {
                create: [
                  {
                    name: mediumFriesOption.name,
                    priceChange: mediumFriesOption.priceDelta,
                    menuItemOptionId: mediumFriesOption.id,
                  },
                ],
              },
            },
          ],
        },
      },
      include: {
        items: {
          include: {
            options: true,
          },
        },
      },
    });
    orderId = order.id;

    expect(order).toBeDefined();
    expect(order.items.length).toBe(2);

    const friesOrderItem = order.items.find(i => i.menuItemId === fries.id);
    expect(friesOrderItem).toBeDefined();
    expect(friesOrderItem?.options.length).toBe(1);
    expect(friesOrderItem?.options[0].name).toBe("Medium");
  });

  // Additional tests can be added here, e.g., updating orders, deleting, querying, etc.
});

// ============================================
// ORDER CONTROLLER TESTS
// ============================================

describe("Order controller tests", () => {
  let testRestaurantId: number;
  let testCategoryId: number;
  let testMenuItemId: number;
  let testUserId: number;
  let ownerToken: string;

  beforeAll(async () => {
    await prisma.$connect();

    // Create test data needed for order items with valid FK references
    const restaurant = await prisma.restaurant.create({
      data: { name: "Order Controller Test Restaurant", address: "456 Test Ave" },
    });
    testRestaurantId = restaurant.id;

    const user = await prisma.user.create({
      data: {
        name: "Order Test Owner",
        username: "order_ctrl_owner_test",
        password: await bcrypt.hash("1234", 10),
        role: "OWNER",
        restaurantId: restaurant.id,
      },
    });
    testUserId = user.id;

    const loginRes = await request(app).post("/user/login").send({
      username: "order_ctrl_owner_test",
      password: "1234",
    });
    ownerToken = loginRes.body.token;

    const category = await prisma.menuCategory.create({
      data: { name: "Order Controller Test Category", restaurantId: restaurant.id },
    });
    testCategoryId = category.id;

    const menuItem = await prisma.menuItem.create({
      data: {
        name: "Test Burger",
        description: "A test burger",
        price: 12.50,
        categoryId: category.id,
        restaurantId: restaurant.id,
      },
    });
    testMenuItemId = menuItem.id;
  });

  afterAll(async () => {
    // Clean up test data in reverse FK order
    if (testMenuItemId) {
      await prisma.menuItem.delete({ where: { id: testMenuItemId } }).catch(() => {});
    }
    if (testCategoryId) {
      await prisma.menuCategory.delete({ where: { id: testCategoryId } }).catch(() => {});
    }
    if (testUserId) {
      await prisma.user.delete({ where: { id: testUserId } }).catch(() => {});
    }
    if (testRestaurantId) {
      await prisma.restaurant.delete({ where: { id: testRestaurantId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  describe("GET /order/all", () => {
    it("returns all orders with status 200", async () => {
      const res = await request(app)
        .get("/order/all")
        .set("authorization", `${ownerToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it("filters orders by 'after' query param", async () => {
      const futureDate = new Date("2099-01-01").toISOString();
      const res = await request(app)
        .get(`/order/all?after=${futureDate}`)
        .set("authorization", `${ownerToken}`);
      expect(res.status).toBe(200);
      expect(res.body).toEqual([]);
    });

    it("returns 400 for invalid date format", async () => {
      const res = await request(app)
        .get("/order/all?after=not-a-date")
        .set("authorization", `${ownerToken}`);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("InvalidDate");
    });
  });

  describe("GET /order/", () => {
    // Note: GET /order/ is routed to get_all (same as /order/all), not get_order.
    // get_order is defined in the controller but never mounted in routes.
    it("returns all orders with status 200 (routes to get_all)", async () => {
      const res = await request(app)
        .get("/order/")
        .set("authorization", `${ownerToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  describe("POST /order/", () => {
    it("creates an order and returns status 201", async () => {
      const orderData = {
        createdAt: new Date(),
        total: 50.00,
        subtotal: 45.00,
        tax: 5.00,
        items: []
      };

      const res = await request(app)
        .post("/order/")
        .set("authorization", `${ownerToken}`)
        .send(orderData);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("id");
      expect(res.body.total).toBe(50.00);
      expect(res.body.subtotal).toBe(45.00);
      expect(res.body.tax).toBe(5.00);

      // Cleanup
      if (res.body.id) {
        await request(app)
          .delete("/order/")
          .set("authorization", `${ownerToken}`)
          .send({ id: res.body.id });
      }
    });

    it("creates an order with items using valid menuItemId", async () => {
      const orderData = {
        createdAt: new Date(),
        total: 25.00,
        subtotal: 22.50,
        tax: 2.50,
        items: [
          {
            menuItemId: testMenuItemId,
            name: "Test Burger",
            basePrice: 12.50,
            totalPrice: 12.50,
            quantity: 1,
            orderId: 0
          }
        ]
      };

      const res = await request(app)
        .post("/order/")
        .set("authorization", `${ownerToken}`)
        .send(orderData);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("id");
      expect(res.body).toHaveProperty("items");
      expect(res.body.items.length).toBe(1);
      expect(res.body.items[0].name).toBe("Test Burger");

      // Cleanup
      if (res.body.id) {
        await prisma.orderItemOption.deleteMany({
          where: { orderItem: { orderId: res.body.id } },
        });
        await prisma.orderItem.deleteMany({
          where: { orderId: res.body.id },
        });
        await prisma.order.delete({ where: { id: res.body.id } });
      }
    });
  });

  describe("PUT /order/", () => {
    it("updates an existing order's status", async () => {
      // Create an order first
      const createRes = await request(app)
        .post("/order/")
        .set("authorization", `${ownerToken}`)
        .send({
          createdAt: new Date(),
          total: 30,
          subtotal: 27,
          tax: 3,
          items: []
        });

      expect(createRes.status).toBe(201);
      const orderId = createRes.body.id;

      // Update the order
      const updateRes = await request(app)
        .put("/order/")
        .set("authorization", `${ownerToken}`)
        .send({
          id: orderId,
          status: "PAID",
          total: 35,
        });

      expect(updateRes.status).toBe(201);
      expect(updateRes.body.status).toBe("PAID");
      expect(updateRes.body.total).toBe(35);

      // Cleanup
      await request(app)
        .delete("/order/")
        .set("authorization", `${ownerToken}`)
        .send({ id: orderId });
    });
  });

  describe("DELETE /order/", () => {
    it("deletes an existing order", async () => {
      // First create an order
      const createRes = await request(app)
        .post("/order/")
        .set("authorization", `${ownerToken}`)
        .send({
          createdAt: new Date(),
          total: 10,
          subtotal: 9,
          tax: 1,
          items: []
        });

      expect(createRes.status).toBe(201);
      const orderId = createRes.body.id;

      // Delete the order
      const deleteRes = await request(app)
        .delete("/order/")
        .set("authorization", `${ownerToken}`)
        .send({ id: orderId });

      expect(deleteRes.status).toBe(201);
    });
  });
});
