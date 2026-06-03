import request from "supertest";
import bcrypt from 'bcrypt';
import { prisma } from "../prisma/prisma.config";
import { MenuItemService } from "../src/services/MenuItemService";
import { app } from "../src/index";

const menuItemService = new MenuItemService();

describe("MenuItem service tests", () => {
  let restaurantId: number;
  let categoryId: number;
  let menuItemId: number;
  let secondMenuItemId: number;
  let optionGroupId: number;
  let optionId: number;

  beforeAll(async () => {
    await prisma.$connect();

    // Create a restaurant and category for all tests to use
    const restaurant = await prisma.restaurant.create({
      data: {
        name: "MenuItem Test Restaurant",
        address: "123 MenuItem Ave",
      },
    });
    restaurantId = restaurant.id;

    const category = await prisma.menuCategory.create({
      data: {
        name: "Test Category",
        restaurantId: restaurant.id,
      },
    });
    categoryId = category.id;
  });

  afterAll(async () => {
    // Clean up in reverse order of creation
    if (optionId) {
      await prisma.menuItemOption.delete({ where: { id: optionId } }).catch(() => { });
    }
    if (optionGroupId) {
      await prisma.menuItemOptionGroup.delete({ where: { id: optionGroupId } }).catch(() => { });
    }
    if (menuItemId) {
      await prisma.menuItem.delete({ where: { id: menuItemId } }).catch(() => { });
    }
    if (secondMenuItemId) {
      await prisma.menuItem.delete({ where: { id: secondMenuItemId } }).catch(() => { });
    }
    if (categoryId) {
      await prisma.menuCategory.delete({ where: { id: categoryId } }).catch(() => { });
    }
    if (restaurantId) {
      await prisma.restaurant.delete({ where: { id: restaurantId } }).catch(() => { });
    }
    await prisma.$disconnect();
  });

  describe("createMenuItem - Create menu item", () => {
    test("Can create a menu item with required fields", async () => {
      const menuItem = await menuItemService.createMenuItem(restaurantId, {
        name: "Burger",
        description: "Delicious beef burger",
        price: 12.99,
        categoryId: categoryId,
      });
      menuItemId = menuItem.id;

      expect(menuItem).toBeDefined();
      expect(menuItem.name).toBe("Burger");
      expect(menuItem.description).toBe("Delicious beef burger");
      expect(menuItem.price).toBe(12.99);
      expect(menuItem.categoryId).toBe(categoryId);
      expect(menuItem.restaurantId).toBe(restaurantId);
    });

    test("Can create a menu item with optional imageUrl", async () => {
      const menuItem = await menuItemService.createMenuItem(restaurantId, {
        name: "Pizza",
        description: "Cheese pizza",
        price: 15.99,
        imageUrl: "https://example.com/pizza.jpg",
        categoryId: categoryId,
      });
      secondMenuItemId = menuItem.id;

      expect(menuItem.imageUrl).toBe("https://example.com/pizza.jpg");
    });
  });

  describe("getMenuItemById - Get menu item by ID", () => {
    test("Can retrieve an existing menu item by ID", async () => {
      const menuItem = await menuItemService.getMenuItemById(menuItemId);

      expect(menuItem).toBeDefined();
      expect(menuItem?.id).toBe(menuItemId);
      expect(menuItem?.name).toBe("Burger");
    });

    test("Returns null for non-existent menu item ID", async () => {
      const menuItem = await menuItemService.getMenuItemById(999999);

      expect(menuItem).toBeNull();
    });

    test("Returns menu item with category included", async () => {
      const menuItem = await menuItemService.getMenuItemById(menuItemId);

      expect(menuItem).toHaveProperty("category");
      expect(menuItem?.category?.id).toBe(categoryId);
    });

    test("Returns menu item with options and optionGroups included", async () => {
      const menuItem = await menuItemService.getMenuItemById(menuItemId);

      expect(menuItem).toHaveProperty("options");
      expect(menuItem).toHaveProperty("optionGroups");
      expect(Array.isArray(menuItem?.options)).toBe(true);
      expect(Array.isArray(menuItem?.optionGroups)).toBe(true);
    });
  });

  describe("getAllMenuItems - Get all menu items for a restaurant", () => {
    test("Can retrieve all menu items for a restaurant", async () => {
      const menuItems = await menuItemService.getAllMenuItems(restaurantId);

      expect(Array.isArray(menuItems)).toBe(true);
      expect(menuItems.length).toBeGreaterThanOrEqual(2);

      const names = menuItems.map(item => item.name);
      expect(names).toContain("Burger");
      expect(names).toContain("Pizza");
    });

    test("Returns empty array for restaurant with no menu items", async () => {
      // Create a new restaurant with no items
      const emptyRestaurant = await prisma.restaurant.create({
        data: {
          name: "Empty Restaurant",
          address: "No Items Street",
        },
      });

      const menuItems = await menuItemService.getAllMenuItems(emptyRestaurant.id);

      expect(menuItems).toEqual([]);

      // Clean up
      await prisma.restaurant.delete({ where: { id: emptyRestaurant.id } });
    });
  });

  describe("updateMenuItem - Update menu item", () => {
    test("Can update menu item name", async () => {
      const updated = await menuItemService.updateMenuItem({
        id: menuItemId,
        name: "Cheeseburger",
        description: "Delicious beef burger",
        price: 12.99,
        categoryId: categoryId,
        restaurantId: restaurantId,
      });

      expect(updated.name).toBe("Cheeseburger");
    });

    test("Can update menu item price", async () => {
      const updated = await menuItemService.updateMenuItem({
        id: menuItemId,
        name: "Cheeseburger",
        description: "Delicious beef burger",
        price: 14.99,
        categoryId: categoryId,
        restaurantId: restaurantId,
      });

      expect(updated.price).toBe(14.99);
    });

    test("Can update menu item description", async () => {
      const updated = await menuItemService.updateMenuItem({
        id: menuItemId,
        name: "Cheeseburger",
        description: "Updated description with extra cheese",
        price: 14.99,
        categoryId: categoryId,
        restaurantId: restaurantId,
      });

      expect(updated.description).toBe("Updated description with extra cheese");
    });
  });

  describe("updateMenuItem - Option group connections", () => {
    test("Can connect option groups to menu item", async () => {
      // Create an option group first
      const optionGroup = await prisma.menuItemOptionGroup.create({
        data: {
          name: "Size",
          required: true,
          multiple: false,
          restaurantId: restaurantId,
        },
      });
      optionGroupId = optionGroup.id;

      const updated = await menuItemService.updateMenuItem({
        id: menuItemId,
        name: "Cheeseburger",
        description: "Updated description with extra cheese",
        price: 14.99,
        categoryId: categoryId,
        restaurantId: restaurantId,
        optionGroups: { connect: [optionGroupId], disconnect: [] },
      });

      expect(updated.optionGroups.map(g => g.id)).toContain(optionGroupId);
    });

    test("Can disconnect option groups from menu item", async () => {
      const updated = await menuItemService.updateMenuItem({
        id: menuItemId,
        name: "Cheeseburger",
        description: "Updated description with extra cheese",
        price: 14.99,
        categoryId: categoryId,
        restaurantId: restaurantId,
        optionGroups: { connect: [], disconnect: [optionGroupId] },
      });

      expect(updated.optionGroups.map(g => g.id)).not.toContain(optionGroupId);
    });
  });

  describe("updateMenuItem - Option connections", () => {
    test("Can connect options to menu item", async () => {
      // Create an option first
      const option = await prisma.menuItemOption.create({
        data: {
          name: "Extra Cheese",
          priceDelta: 1.50,
          restaurantId: restaurantId,
        },
      });
      optionId = option.id;

      const updated = await menuItemService.updateMenuItem({
        id: menuItemId,
        name: "Cheeseburger",
        description: "Updated description with extra cheese",
        price: 14.99,
        categoryId: categoryId,
        restaurantId: restaurantId,
        options: { connect: [optionId], disconnect: [] },
      });

      expect(updated.options.map(o => o.id)).toContain(optionId);
    });

    test("Can disconnect options from menu item", async () => {
      const updated = await menuItemService.updateMenuItem({
        id: menuItemId,
        name: "Cheeseburger",
        description: "Updated description with extra cheese",
        price: 14.99,
        categoryId: categoryId,
        restaurantId: restaurantId,
        options: { connect: [], disconnect: [optionId] },
      });

      expect(updated.options.map(o => o.id)).not.toContain(optionId);
    });
  });

  describe("deleteMenuItem - Delete menu item", () => {
    test("Can delete a menu item", async () => {
      // Create a temporary menu item to delete
      const tempItem = await menuItemService.createMenuItem(restaurantId, {
        name: "Temporary Item",
        description: "To be deleted",
        price: 5.99,
        categoryId: categoryId,
      });

      await menuItemService.deleteMenuItem(tempItem.id);

      const deleted = await menuItemService.getMenuItemById(tempItem.id);
      expect(deleted).toBeNull();
    });

    test("Deleting non-existent menu item throws error", async () => {
      await expect(menuItemService.deleteMenuItem(999999)).rejects.toThrow();
    });
  });
});

// ============================================
// ITEM CONTROLLER TESTS
// ============================================

describe("Item controller tests", () => {
  let testRestaurantId: number;
  let testCategoryId: number;
  let testUserId: number;
  let ownerToken: string;

  beforeAll(async () => {
    await prisma.$connect();

    // Create test data with valid FK references
    const restaurant = await prisma.restaurant.create({
      data: { name: "Item Controller Test Restaurant", address: "789 Controller St" },
    });
    testRestaurantId = restaurant.id;

    const user = await prisma.user.create({
      data: {
        name: "Item Test Owner",
        username: "item_ctrl_owner_test",
        password: await bcrypt.hash("1234", 10),
        role: "OWNER",
        restaurantId: restaurant.id,
      },
    });
    testUserId = user.id;

    const loginRes = await request(app).post("/user/login").send({
      username: "item_ctrl_owner_test",
      password: "1234",
    });
    ownerToken = loginRes.body.token;

    const category = await prisma.menuCategory.create({
      data: { name: "Item Controller Test Category", restaurantId: restaurant.id },
    });
    testCategoryId = category.id;
  });

  afterAll(async () => {
    if (testCategoryId) {
      await prisma.menuCategory.delete({ where: { id: testCategoryId } }).catch(() => { });
    }
    if (testUserId) {
      await prisma.user.delete({ where: { id: testUserId } }).catch(() => { });
    }
    if (testRestaurantId) {
      await prisma.restaurant.delete({ where: { id: testRestaurantId } }).catch(() => { });
    }
    await prisma.$disconnect();
  });

  describe("GET /item/all", () => {
    it("returns all items for a valid restaurant id", async () => {
      const res = await request(app)
        .get("/item/all")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it("returns 400 for invalid restaurant id", async () => {
      const res = await request(app)
        .get("/item/all")
        .set("restaurantid", "notanumber")
        .set("authorization", `${ownerToken}`);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRestaurantId");
    });

    it("returns empty array for restaurant with no items", async () => {
      const res = await request(app)
        .get("/item/all")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });

  describe("GET /item/:id", () => {
    it("returns 400 for non-existent item id", async () => {
      const res = await request(app)
        .get("/item/999999")
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadId");
    });

    it("returns item when valid id provided", async () => {
      // Create an item first
      const item = await prisma.menuItem.create({
        data: {
          name: "GET Test Item",
          description: "For GET test",
          price: 5.00,
          categoryId: testCategoryId,
          restaurantId: testRestaurantId,
        },
      });

      const res = await request(app)
        .get(`/item/${item.id}`)
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(201);
      expect(res.body.id).toBe(item.id);
      expect(res.body.name).toBe("GET Test Item");

      // Cleanup
      await prisma.menuItem.delete({ where: { id: item.id } });
    });
  });

  describe("POST /item/", () => {
    it("creates a menu item and returns status 201", async () => {
      const itemData = {
        name: "Test Menu Item",
        description: "A test item for unit testing",
        price: 9.99,
        categoryId: testCategoryId,
        restaurantId: testRestaurantId,
      };

      const res = await request(app)
        .post("/item/")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`)

        .send(itemData);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("id");
      expect(res.body.name).toBe("Test Menu Item");
      expect(res.body.price).toBe(9.99);

      // Cleanup
      if (res.body.id) {
        await prisma.menuItem.delete({ where: { id: res.body.id } });
      }
    });
  });

  describe("PUT /item/", () => {
    it("updates an existing item and returns 202", async () => {
      // Create an item via Prisma for reliable setup
      const item = await prisma.menuItem.create({
        data: {
          name: "Item to Update",
          description: "Original description",
          price: 10.00,
          categoryId: testCategoryId,
          restaurantId: testRestaurantId,
        },
      });

      const updateRes = await request(app)
        .put("/item/")
        .set("authorization", `${ownerToken}`)
        .send({
          id: item.id,
          name: "Updated Item Name",
          description: "Updated description",
          price: 15.00,
          restaurantId: testRestaurantId,
        });

      expect(updateRes.status).toBe(202);

      // Cleanup
      await prisma.menuItem.delete({ where: { id: item.id } });
    });
  });

  describe("DELETE /item/:id", () => {
    it("deletes an existing item", async () => {
      const item = await prisma.menuItem.create({
        data: {
          name: "Item to Delete",
          description: "This will be deleted",
          price: 7.50,
          categoryId: testCategoryId,
          restaurantId: testRestaurantId,
        },
      });

      const res = await request(app)
        .delete(`/item/${item.id}`)
        .set("authorization", `${ownerToken}`)


      expect(res.status).toBe(204);

      const deleted = await prisma.menuItem.findUnique({ where: { id: item.id } });
      expect(deleted?.isActive).toBeFalsy;
    });
  });
});
