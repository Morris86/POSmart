import request from "supertest";
import bcrypt from 'bcrypt';
import { prisma } from "../prisma/prisma.config";
import { MenuCategoryService } from "../src/services/MenuCategoryService";
import { app } from "../src/index";

const menuCategoryService = new MenuCategoryService();

describe("Navitem (MenuCategory) controller tests", () => {
  let restaurantId: number;
  let categoryId: number;
  let secondCategoryId: number;
  let menuItemId: number;
  let secondMenuItemId: number;

  beforeAll(async () => {
    await prisma.$connect();

    // Create a restaurant for all tests to use
    const restaurant = await prisma.restaurant.create({
      data: {
        name: "Navitem Test Restaurant",
        address: "456 Test Ave",
      },
    });
    restaurantId = restaurant.id;
  });

  afterAll(async () => {
    // Clean up in reverse order of creation to avoid FK constraint errors
    if (menuItemId) {
      await prisma.menuItem.delete({ where: { id: menuItemId } }).catch(() => {});
    }
    if (secondMenuItemId) {
      await prisma.menuItem.delete({ where: { id: secondMenuItemId } }).catch(() => {});
    }
    if (categoryId) {
      await prisma.menuCategory.delete({ where: { id: categoryId } }).catch(() => {});
    }
    if (secondCategoryId) {
      await prisma.menuCategory.delete({ where: { id: secondCategoryId } }).catch(() => {});
    }
    if (restaurantId) {
      await prisma.restaurant.delete({ where: { id: restaurantId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  describe("post_navitem - Create category", () => {
    test("Can create a new menu category with required fields", async () => {
      // Create category using service (simulating controller logic)
      const category = await menuCategoryService.createCategory(restaurantId, {
        name: "Appetizers",
        restaurantId: restaurantId,
      });
      categoryId = category.id;

      expect(category).toBeDefined();
      expect(category.name).toBe("Appetizers");
      expect(category.restaurantId).toBe(restaurantId);
      expect(category.menuItems).toEqual([]);
    });

    test("Can create a category with menu items connected", async () => {
      // First create a menu item
      const menuItem = await prisma.menuItem.create({
        data: {
          name: "Test Item For Category",
          description: "Test description",
          price: 9.99,
          categoryId: categoryId, // assign to existing category first
          restaurantId: restaurantId,
        },
      });

      // Create a new category, then connect the menu item via update
      const newCategory = await menuCategoryService.createCategory(restaurantId, {
        name: "Category With Items",
        restaurantId: restaurantId,
      });

      const categoryWithItems = await menuCategoryService.updateCategory(newCategory.id, {
        menuItems: {
          connect: [menuItem.id],
          disconnect: [],
        },
      });

      expect(categoryWithItems.menuItems.length).toBe(1);
      expect(categoryWithItems.menuItems[0].id).toBe(menuItem.id);

      // Clean up
      await prisma.menuItem.delete({ where: { id: menuItem.id } });
      await prisma.menuCategory.delete({ where: { id: categoryWithItems.id } });
    });
  });

  describe("get_navitem - Get category by ID", () => {
    test("Can retrieve an existing category by ID", async () => {
      const category = await menuCategoryService.getCategoryById(categoryId);

      expect(category).toBeDefined();
      expect(category?.id).toBe(categoryId);
      expect(category?.name).toBe("Appetizers");
    });

    test("Returns null for non-existent category ID", async () => {
      const category = await menuCategoryService.getCategoryById(999999);

      expect(category).toBeNull();
    });

    test("Returns category with menuItems included", async () => {
      const category = await menuCategoryService.getCategoryById(categoryId);

      expect(category).toBeDefined();
      expect(category).toHaveProperty("menuItems");
      expect(Array.isArray(category?.menuItems)).toBe(true);
    });
  });

  describe("put_navitem - Update category", () => {
    test("Can update category name", async () => {
      const updated = await menuCategoryService.updateCategory(categoryId, {
        name: "Starters",
      });

      expect(updated.name).toBe("Starters");
    });

    test("Can connect menu items to a category", async () => {
      // Create menu items first
      const menuItem = await prisma.menuItem.create({
        data: {
          name: "Spring Rolls",
          description: "Crispy spring rolls",
          price: 8.99,
          categoryId: categoryId,
          restaurantId: restaurantId,
        },
      });
      menuItemId = menuItem.id;

      const secondMenuItem = await prisma.menuItem.create({
        data: {
          name: "Dumplings",
          description: "Steamed dumplings",
          price: 7.99,
          categoryId: categoryId,
          restaurantId: restaurantId,
        },
      });
      secondMenuItemId = secondMenuItem.id;

      // Get the category with its menu items
      const categoryWithItems = await menuCategoryService.getCategoryById(categoryId);

      expect(categoryWithItems?.menuItems.length).toBe(2);
      expect(categoryWithItems?.menuItems.map(i => i.id)).toContain(menuItemId);
      expect(categoryWithItems?.menuItems.map(i => i.id)).toContain(secondMenuItemId);
    });

    test("Can update category with connect/disconnect for menu items", async () => {
      // Create a new category for testing connect/disconnect
      const newCategory = await menuCategoryService.createCategory(restaurantId, {
        name: "Main Dishes",
        restaurantId: restaurantId,
      });
      secondCategoryId = newCategory.id;

      // Update to connect secondMenuItem to the new category
      const updated = await menuCategoryService.updateCategory(secondCategoryId, {
        menuItems: {
          connect: [secondMenuItemId],
          disconnect: [],
        },
      });

      expect(updated.menuItems.map(i => i.id)).toContain(secondMenuItemId);

      // Now disconnect the item
      const afterDisconnect = await menuCategoryService.updateCategory(secondCategoryId, {
        menuItems: {
          connect: [],
          disconnect: [secondMenuItemId],
        },
      });

      expect(afterDisconnect.menuItems.map(i => i.id)).not.toContain(secondMenuItemId);
    });

    test("Can look up categories by restaurantId", async () => {
      const categories = await menuCategoryService.getCategoriesByRestaurant(restaurantId);

      expect(categories.length).toBeGreaterThanOrEqual(2);
      const categoryNames = categories.map(c => c.name);
      expect(categoryNames).toContain("Starters");
      expect(categoryNames).toContain("Main Dishes");
    });

    test("Can find category by name from restaurant categories (controller pattern)", async () => {
      // This tests the pattern used in put_navitem controller
      const categories = await menuCategoryService.getCategoriesByRestaurant(restaurantId);
      const foundCategory = categories.find(c => c.name === "Starters");

      expect(foundCategory).toBeDefined();
      expect(foundCategory?.id).toBe(categoryId);
    });

    test("Returns undefined when category name not found (controller pattern)", async () => {
      const categories = await menuCategoryService.getCategoriesByRestaurant(restaurantId);
      const foundCategory = categories.find(c => c.name === "NonExistent");

      expect(foundCategory).toBeUndefined();
    });
  });

  describe("delete_navitem - Delete category", () => {
    test("Can delete a category using service", async () => {
      // Create a temporary category to delete
      const tempCategory = await menuCategoryService.createCategory(restaurantId, {
        name: "Temporary Category",
        restaurantId: restaurantId,
      });

      // Delete the category using service
      await menuCategoryService.deleteCategory(tempCategory.id);

      // Verify it's deleted
      const deleted = await menuCategoryService.getCategoryById(tempCategory.id);

      expect(deleted).toBeNull();
    });

    test("Deleting non-existent category throws error", async () => {
      await expect(
        menuCategoryService.deleteCategory(999999)
      ).rejects.toThrow();
    });
  });

  describe("Integration tests - Category with menu items workflow", () => {
    test("Full workflow: create category, add items, update, and verify", async () => {
      // Create a new category using service
      const category = await menuCategoryService.createCategory(restaurantId, {
        name: "Desserts",
        restaurantId: restaurantId,
      });

      expect(category.menuItems.length).toBe(0);

      // Create a menu item in this category
      const dessertItem = await prisma.menuItem.create({
        data: {
          name: "Ice Cream",
          description: "Vanilla ice cream",
          price: 5.99,
          categoryId: category.id,
          restaurantId: restaurantId,
        },
      });

      // Verify item is in category
      const categoryWithItems = await menuCategoryService.getCategoryById(category.id);

      expect(categoryWithItems?.menuItems.length).toBe(1);
      expect(categoryWithItems?.menuItems[0].name).toBe("Ice Cream");

      // Update category name using service
      const updatedCategory = await menuCategoryService.updateCategory(category.id, {
        name: "Sweet Treats",
      });

      expect(updatedCategory.name).toBe("Sweet Treats");
      expect(updatedCategory.menuItems.length).toBe(1);

      // Clean up
      await prisma.menuItem.delete({ where: { id: dessertItem.id } });
      await menuCategoryService.deleteCategory(category.id);
    });

    test("Simulates put_navitem controller logic for updating menu items", async () => {
      // This test simulates the exact logic in put_navitem controller
      const category = await menuCategoryService.createCategory(restaurantId, {
        name: "Test Update Category",
        restaurantId: restaurantId,
      });

      // Create menu items
      const item1 = await prisma.menuItem.create({
        data: {
          name: "Item 1",
          description: "First item",
          price: 10.00,
          categoryId: category.id,
          restaurantId: restaurantId,
        },
      });

      const item2 = await prisma.menuItem.create({
        data: {
          name: "Item 2",
          description: "Second item",
          price: 12.00,
          categoryId: category.id,
          restaurantId: restaurantId,
        },
      });

      // Get current category state (simulating controller)
      const categories = await menuCategoryService.getCategoriesByRestaurant(restaurantId);
      const currentCategory = categories.find(c => c.name === "Test Update Category");

      expect(currentCategory).toBeDefined();

      // Simulate the controller logic for calculating connect/disconnect
      const currentItemIds = currentCategory!.menuItems?.map(item => item.id) ?? [];
      const newItemIds = [item1.id]; // Only keep item1, remove item2

      const toConnect = newItemIds.filter(itemId => !currentItemIds.includes(itemId));
      const toDisconnect = currentItemIds.filter(itemId => !newItemIds.includes(itemId));

      expect(toConnect).toEqual([]);
      expect(toDisconnect).toContain(item2.id);

      // Apply the update
      const updated = await menuCategoryService.updateCategory(currentCategory!.id, {
        name: "Test Update Category",
        menuItems: {
          connect: toConnect,
          disconnect: toDisconnect,
        },
      });

      // Verify only item1 remains
      expect(updated.menuItems.length).toBe(1);
      expect(updated.menuItems[0].id).toBe(item1.id);

      // Clean up
      await prisma.menuItem.delete({ where: { id: item1.id } });
      await prisma.menuItem.delete({ where: { id: item2.id } });
      await menuCategoryService.deleteCategory(category.id);
    });
  });
});

// ============================================
// NAVITEM (Category) CONTROLLER TESTS
// ============================================

describe("Navitem HTTP controller tests", () => {
  let testRestaurantId: number;
  let testCategoryId: number;
  let testMenuItemId: number;
  let testUserId: number;
  let ownerToken: string;

  beforeAll(async () => {
    await prisma.$connect();

    const restaurant = await prisma.restaurant.create({
      data: { name: "Navitem Controller Test Restaurant", address: "789 Navitem Blvd" },
    });
    testRestaurantId = restaurant.id;

    const user = await prisma.user.create({
      data: {
        name: "Navitem Test Owner",
        username: "navitem_ctrl_owner_test",
        password: await bcrypt.hash("1234", 10),
        role: "OWNER",
        restaurantId: restaurant.id,
      },
    });
    testUserId = user.id;

    const loginRes = await request(app).post("/user/login").send({
      username: "navitem_ctrl_owner_test",
      password: "1234",
    });
    ownerToken = loginRes.body.token;

    const category = await prisma.menuCategory.create({
      data: { name: "Navitem Test Category", restaurantId: restaurant.id },
    });
    testCategoryId = category.id;

    const menuItem = await prisma.menuItem.create({
      data: {
        name: "Navitem Test Item",
        description: "For navitem controller tests",
        price: 12.00,
        categoryId: category.id,
        restaurantId: restaurant.id,
      },
    });
    testMenuItemId = menuItem.id;
  });

  afterAll(async () => {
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

  describe("GET /item/navitem", () => {
    it("returns all categories for a valid restaurant id", async () => {
      const res = await request(app)
        .get("/item/navitem")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });

    it("returns 400 for invalid restaurant id", async () => {
      const res = await request(app)
        .get("/item/navitem")
        .set("restaurantid", "notanumber")
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });

  describe("GET /item/navitem/:id", () => {
    it("returns a category when valid id provided", async () => {
      const res = await request(app)
        .get(`/item/navitem/${testCategoryId}`)
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(testCategoryId);
      expect(res.body.name).toBe("Navitem Test Category");
      expect(res.body).toHaveProperty("menuItems");
    });

    it("returns 404 for non-existent category id", async () => {
      const res = await request(app)
        .get("/item/navitem/999999")
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NotFound");
    });

    it("returns 400 for invalid id", async () => {
      const res = await request(app)
        .get("/item/navitem/notanumber")
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });

  describe("POST /item/navitem", () => {
    it("creates a category and returns 201", async () => {
      const res = await request(app)
        .post("/item/navitem")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`)
        .send({
          name: "New Category",
          restaurantId: testRestaurantId,
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("id");
      expect(res.body.name).toBe("New Category");
      expect(res.body.restaurantId).toBe(testRestaurantId);
      expect(res.body.menuItems).toEqual([]);

      if (res.body.id) {
        await prisma.menuCategory.delete({ where: { id: res.body.id } });
      }
    });

    it("creates a category with menu items connected", async () => {
      const res = await request(app)
        .post("/item/navitem")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`)
        .send({
          name: "Category With Items",
          restaurantId: testRestaurantId,
          menuItems: [testMenuItemId],
        });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe("Category With Items");
      expect(res.body.menuItems.length).toBe(1);

      if (res.body.id) {
        await prisma.menuCategory.delete({ where: { id: res.body.id } });
      }
    });

    it("returns 400 when name is missing", async () => {
      const res = await request(app)
        .post("/item/navitem")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`)
        .send({ restaurantId: testRestaurantId });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });

  describe("PUT /item/navitem", () => {
    it("updates a category name and returns 200", async () => {
      const category = await prisma.menuCategory.create({
        data: { name: "To Update", restaurantId: testRestaurantId },
      });

      const res = await request(app)
        .put("/item/navitem")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`)
        .send({
          id: category.id,
          name: "Updated Category",
          restaurantId: testRestaurantId,
        });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Updated Category");

      await prisma.menuCategory.delete({ where: { id: category.id } });
    });

    it("updates a category with menu item connect/disconnect", async () => {
      const category = await prisma.menuCategory.create({
        data: { name: "Connect Test", restaurantId: testRestaurantId },
      });

      const res = await request(app)
        .put("/item/navitem")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`)
        .send({
          id: category.id,
          name: "Connect Test",
          restaurantId: testRestaurantId,
          menuItems: {
            connect: [testMenuItemId],
            disconnect: [],
          },
        });

      expect(res.status).toBe(200);
      expect(res.body.menuItems.length).toBe(1);
      expect(res.body.menuItems[0].id).toBe(testMenuItemId);

      await prisma.menuCategory.delete({ where: { id: category.id } });
    });

    it("returns 404 for non-existent category id", async () => {
      const res = await request(app)
        .put("/item/navitem")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`)
        .send({
          id: 999999,
          name: "No Such Category",
          restaurantId: testRestaurantId,
        });

      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NotFound");
    });
  });

  describe("DELETE /item/navitem/:id", () => {
    it("deletes a category and returns 204", async () => {
      const category = await prisma.menuCategory.create({
        data: { name: "To Delete", restaurantId: testRestaurantId },
      });

      const res = await request(app)
        .delete(`/item/navitem/${category.id}`)
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(204);

      const deleted = await prisma.menuCategory.findUnique({ where: { id: category.id } });
      expect(deleted).toBeNull();
    });

    it("returns 400 for invalid id", async () => {
      const res = await request(app)
        .delete("/item/navitem/notanumber")
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });
});
