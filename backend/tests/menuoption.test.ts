import request from "supertest";
import bcrypt from 'bcrypt';
import { prisma } from "../prisma/prisma.config";
import { MenuItemOptionService } from "../src/services/MenuItemOptionService";
import { app } from "../src/index";

const menuItemOptionService = new MenuItemOptionService();

describe("MenuItemOption service tests", () => {
  let restaurantId: number;
  let categoryId: number;
  let menuItemId: number;
  let secondMenuItemId: number;
  let optionId: number;
  let secondOptionId: number;
  let optionGroupId: number;
  let secondOptionGroupId: number;

  beforeAll(async () => {
    await prisma.$connect();

    // Create restaurant, category, and menu items for all tests
    const restaurant = await prisma.restaurant.create({
      data: {
        name: "Option Test Restaurant",
        address: "555 Option Blvd",
      },
    });
    restaurantId = restaurant.id;

    const category = await prisma.menuCategory.create({
      data: {
        name: "Options Test Category",
        restaurantId: restaurant.id,
      },
    });
    categoryId = category.id;

    const menuItem = await prisma.menuItem.create({
      data: {
        name: "Test Burger",
        description: "A burger for testing options",
        price: 10.99,
        categoryId: category.id,
        restaurantId: restaurant.id,
      },
    });
    menuItemId = menuItem.id;

    const secondMenuItem = await prisma.menuItem.create({
      data: {
        name: "Test Fries",
        description: "Fries for testing options",
        price: 4.99,
        categoryId: category.id,
        restaurantId: restaurant.id,
      },
    });
    secondMenuItemId = secondMenuItem.id;
  });

  afterAll(async () => {
    // Clean up in reverse order
    if (optionId) {
      await prisma.menuItemOption.delete({ where: { id: optionId } }).catch(() => {});
    }
    if (secondOptionId) {
      await prisma.menuItemOption.delete({ where: { id: secondOptionId } }).catch(() => {});
    }
    if (optionGroupId) {
      await prisma.menuItemOptionGroup.delete({ where: { id: optionGroupId } }).catch(() => {});
    }
    if (secondOptionGroupId) {
      await prisma.menuItemOptionGroup.delete({ where: { id: secondOptionGroupId } }).catch(() => {});
    }
    if (menuItemId) {
      await prisma.menuItem.delete({ where: { id: menuItemId } }).catch(() => {});
    }
    if (secondMenuItemId) {
      await prisma.menuItem.delete({ where: { id: secondMenuItemId } }).catch(() => {});
    }
    if (categoryId) {
      await prisma.menuCategory.delete({ where: { id: categoryId } }).catch(() => {});
    }
    if (restaurantId) {
      await prisma.restaurant.delete({ where: { id: restaurantId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  describe("createOption - Create menu item option", () => {
    test("Can create an option with required fields", async () => {
      const option = await menuItemOptionService.createOption(restaurantId, {
        name: "Extra Cheese",
        priceDelta: 1.50,
        restaurantId: restaurantId,
      });
      optionId = option.id;

      expect(option).toBeDefined();
      expect(option.name).toBe("Extra Cheese");
      expect(option.priceDelta).toBe(1.50);
    });

    test("Can create an option with zero price delta", async () => {
      const option = await menuItemOptionService.createOption(restaurantId, {
        name: "No Onions",
        priceDelta: 0,
        restaurantId: restaurantId,
      });
      secondOptionId = option.id;

      expect(option.priceDelta).toBe(0);
    });

    test("Can create an option connected to menu items", async () => {
      const option = await menuItemOptionService.createOption(restaurantId, {
        name: "Add Bacon",
        priceDelta: 2.00,
        restaurantId: restaurantId,
        menuItems: [menuItemId],
      });

      expect(option).toBeDefined();
      expect(option.name).toBe("Add Bacon");

      // Clean up
      await prisma.menuItemOption.delete({ where: { id: option.id } });
    });
  });

  describe("getOptionsForMenuItem - Get options for a menu item", () => {
    test("Can retrieve options for a menu item", async () => {
      // Connect option to menu item first
      await menuItemOptionService.updateOption(optionId, {
        id: optionId,
        name: "Extra Cheese",
        priceDelta: 1.50,
        menuItems: { connect: [menuItemId], disconnect: [] },
      });

      const options = await menuItemOptionService.getOptionsForMenuItem(menuItemId);

      expect(Array.isArray(options)).toBe(true);
      expect(options.length).toBeGreaterThanOrEqual(1);
      expect(options.map(o => o.id)).toContain(optionId);
    });

    test("Returns empty array for menu item with no options", async () => {
      const options = await menuItemOptionService.getOptionsForMenuItem(secondMenuItemId);

      expect(options).toEqual([]);
    });
  });

  describe("updateOption - Update menu item option", () => {
    test("Can update option name", async () => {
      const updated = await menuItemOptionService.updateOption(optionId, {
        id: optionId,
        name: "Double Cheese",
        priceDelta: 1.50,
      });

      expect(updated.name).toBe("Double Cheese");
    });

    test("Can update option price delta", async () => {
      const updated = await menuItemOptionService.updateOption(optionId, {
        id: optionId,
        name: "Double Cheese",
        priceDelta: 2.50,
      });

      expect(updated.priceDelta).toBe(2.50);
    });

    test("Can connect option to additional menu items", async () => {
      const updated = await menuItemOptionService.updateOption(optionId, {
        id: optionId,
        name: "Double Cheese",
        priceDelta: 2.50,
        menuItems: { connect: [secondMenuItemId], disconnect: [] },
      });

      expect(updated).toBeDefined();
    });

    test("Can disconnect option from menu items", async () => {
      const updated = await menuItemOptionService.updateOption(optionId, {
        id: optionId,
        name: "Double Cheese",
        priceDelta: 2.50,
        menuItems: { connect: [], disconnect: [secondMenuItemId] },
      });

      expect(updated).toBeDefined();
    });
  });

  describe("createOptionGroup - Create option group", () => {
    test("Can create an option group with required fields", async () => {
      const group = await menuItemOptionService.createOptionGroup(restaurantId, {
        name: "Size",
        required: true,
        multiple: false,
        restaurantId: restaurantId,
      });
      optionGroupId = group.id;

      expect(group).toBeDefined();
      expect(group.name).toBe("Size");
      expect(group.required).toBe(true);
    });

    test("Can create an optional group", async () => {
      const group = await menuItemOptionService.createOptionGroup(restaurantId, {
        name: "Add-ons",
        required: false,
        multiple: false,
        restaurantId: restaurantId,
      });
      secondOptionGroupId = group.id;

      expect(group.required).toBe(false);
    });

    test("Can create an option group with options connected", async () => {
      const group = await menuItemOptionService.createOptionGroup(restaurantId, {
        name: "Temp Group",
        required: true,
        multiple: false,
        restaurantId: restaurantId,
        options: [optionId],
      });

      expect(group.options.length).toBe(1);
      expect(group.options[0].id).toBe(optionId);

      // Clean up
      await prisma.menuItemOptionGroup.delete({ where: { id: group.id } });
    });

    test("Can create an option group connected to menu items", async () => {
      const group = await menuItemOptionService.createOptionGroup(restaurantId, {
        name: "Temp Group 2",
        required: true,
        multiple: false,
        restaurantId: restaurantId,
        menuItems: [menuItemId],
      });

      expect(group.menuItems.length).toBe(1);
      expect(group.menuItems[0].id).toBe(menuItemId);

      // Clean up
      await prisma.menuItemOptionGroup.delete({ where: { id: group.id } });
    });

    test("Can create an option group with contained items", async () => {
      const group = await menuItemOptionService.createOptionGroup(restaurantId, {
        name: "Temp Group 3",
        required: true,
        multiple: false,
        restaurantId: restaurantId,
        containedItems: [secondMenuItemId],
      });

      expect(group.containedItems.length).toBe(1);
      expect(group.containedItems[0].id).toBe(secondMenuItemId);

      // Clean up
      await prisma.menuItemOptionGroup.delete({ where: { id: group.id } });
    });
  });

  describe("getOptionsForGroup - Get options for a group", () => {
    test("Can retrieve options belonging to a group", async () => {
      // Connect option to group first
      await menuItemOptionService.updateOptionGroup(optionGroupId, {
        id: optionGroupId,
        name: "Size",
        required: true,
        options: { connect: [optionId], disconnect: [] },
      });

      const options = await menuItemOptionService.getOptionsForGroup(optionGroupId);

      expect(Array.isArray(options)).toBe(true);
      expect(options.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("updateOptionGroup - Update option group", () => {
    test("Can update group name", async () => {
      const updated = await menuItemOptionService.updateOptionGroup(optionGroupId, {
        id: optionGroupId,
        name: "Portion Size",
        required: true,
      });

      expect(updated.name).toBe("Portion Size");
    });

    test("Can update group required status", async () => {
      const updated = await menuItemOptionService.updateOptionGroup(optionGroupId, {
        id: optionGroupId,
        name: "Portion Size",
        required: false,
      });

      expect(updated.required).toBe(false);
    });

    test("Can connect options to group", async () => {
      const updated = await menuItemOptionService.updateOptionGroup(optionGroupId, {
        id: optionGroupId,
        name: "Portion Size",
        required: false,
        options: { connect: [secondOptionId], disconnect: [] },
      });

      expect(updated.options.map(o => o.id)).toContain(secondOptionId);
    });

    test("Can disconnect options from group", async () => {
      const updated = await menuItemOptionService.updateOptionGroup(optionGroupId, {
        id: optionGroupId,
        name: "Portion Size",
        required: false,
        options: { connect: [], disconnect: [secondOptionId] },
      });

      expect(updated.options.map(o => o.id)).not.toContain(secondOptionId);
    });

    test("Can connect menu items to group", async () => {
      const updated = await menuItemOptionService.updateOptionGroup(optionGroupId, {
        id: optionGroupId,
        name: "Portion Size",
        required: false,
        menuItems: { connect: [menuItemId], disconnect: [] },
      });

      expect(updated.menuItems.map(i => i.id)).toContain(menuItemId);
    });

    test("Can disconnect menu items from group", async () => {
      const updated = await menuItemOptionService.updateOptionGroup(optionGroupId, {
        id: optionGroupId,
        name: "Portion Size",
        required: false,
        menuItems: { connect: [], disconnect: [menuItemId] },
      });

      expect(updated.menuItems.map(i => i.id)).not.toContain(menuItemId);
    });

    test("Can connect contained items to group", async () => {
      const updated = await menuItemOptionService.updateOptionGroup(optionGroupId, {
        id: optionGroupId,
        name: "Portion Size",
        required: false,
        containedItems: { connect: [secondMenuItemId], disconnect: [] },
      });

      expect(updated.containedItems.map(i => i.id)).toContain(secondMenuItemId);
    });

    test("Can disconnect contained items from group", async () => {
      const updated = await menuItemOptionService.updateOptionGroup(optionGroupId, {
        id: optionGroupId,
        name: "Portion Size",
        required: false,
        containedItems: { connect: [], disconnect: [secondMenuItemId] },
      });

      expect(updated.containedItems.map(i => i.id)).not.toContain(secondMenuItemId);
    });
  });

  describe("deleteOption - Delete option", () => {
    test("Can delete an option", async () => {
      const tempOption = await menuItemOptionService.createOption(restaurantId, {
        name: "Temp Option",
        priceDelta: 0.50,
        restaurantId: restaurantId,
      });

      await menuItemOptionService.deleteOption(tempOption.id);

      const options = await prisma.menuItemOption.findUnique({
        where: { id: tempOption.id },
      });
      expect(options).toBeNull();
    });

    test("Deleting non-existent option throws error", async () => {
      await expect(menuItemOptionService.deleteOption(999999)).rejects.toThrow();
    });
  });

  describe("deleteOptionGroup - Delete option group", () => {
    test("Can delete an option group", async () => {
      const tempGroup = await menuItemOptionService.createOptionGroup(restaurantId, {
        name: "Temp Group",
        required: false,
        multiple: false,
        restaurantId: restaurantId,
      });

      await menuItemOptionService.deleteOptionGroup(tempGroup.id);

      const group = await prisma.menuItemOptionGroup.findUnique({
        where: { id: tempGroup.id },
      });
      expect(group).toBeNull();
    });

    test("Deleting non-existent option group throws error", async () => {
      await expect(menuItemOptionService.deleteOptionGroup(999999)).rejects.toThrow();
    });
  });

  describe("Integration tests - Option and group workflow", () => {
    test("Full workflow: create group with options, assign to menu item", async () => {
      // Create options for sizes
      const smallOption = await menuItemOptionService.createOption(restaurantId, {
        name: "Small",
        priceDelta: -1.00,
        restaurantId: restaurantId,
      });
      const mediumOption = await menuItemOptionService.createOption(restaurantId, {
        name: "Medium",
        priceDelta: 0,
        restaurantId: restaurantId,
      });
      const largeOption = await menuItemOptionService.createOption(restaurantId, {
        name: "Large",
        priceDelta: 2.00,
        restaurantId: restaurantId,
      });

      // Create a size group with these options
      const sizeGroup = await menuItemOptionService.createOptionGroup(restaurantId, {
        name: "Drink Size",
        required: true,
        multiple: false,
        restaurantId: restaurantId,
        options: [smallOption.id, mediumOption.id, largeOption.id],
        menuItems: [menuItemId],
      });

      expect(sizeGroup.options.length).toBe(3);
      expect(sizeGroup.menuItems.length).toBe(1);

      // Verify options are connected
      const options = await menuItemOptionService.getOptionsForGroup(sizeGroup.id);
      expect(options.length).toBe(3);

      // Clean up
      await menuItemOptionService.deleteOptionGroup(sizeGroup.id);
      await menuItemOptionService.deleteOption(smallOption.id);
      await menuItemOptionService.deleteOption(mediumOption.id);
      await menuItemOptionService.deleteOption(largeOption.id);
    });
  });
});

// ============================================
// SUBITEM (Option) CONTROLLER TESTS
// ============================================

describe("Subitem HTTP controller tests", () => {
  let testRestaurantId: number;
  let testCategoryId: number;
  let testMenuItemId: number;
  let testUserId: number;
  let ownerToken: string;

  beforeAll(async () => {
    await prisma.$connect();

    const restaurant = await prisma.restaurant.create({
      data: { name: "Subitem Controller Test Restaurant", address: "123 Subitem St" },
    });
    testRestaurantId = restaurant.id;

    const user = await prisma.user.create({
      data: {
        name: "Subitem Test Owner",
        username: "subitem_ctrl_owner_test",
        password: await bcrypt.hash("1234", 10),
        role: "OWNER",
        restaurantId: restaurant.id,
      },
    });
    testUserId = user.id;

    const loginRes = await request(app).post("/user/login").send({
      username: "subitem_ctrl_owner_test",
      password: "1234",
    });
    ownerToken = loginRes.body.token;

    const category = await prisma.menuCategory.create({
      data: { name: "Subitem Test Category", restaurantId: restaurant.id },
    });
    testCategoryId = category.id;

    const menuItem = await prisma.menuItem.create({
      data: {
        name: "Subitem Test Item",
        description: "For subitem controller tests",
        price: 10.00,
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

  describe("GET /item/subitem", () => {
    it("returns all options for a valid restaurant id", async () => {
      const res = await request(app)
        .get("/item/subitem")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it("returns 400 for invalid restaurant id", async () => {
      const res = await request(app)
        .get("/item/subitem")
        .set("restaurantid", "notanumber")
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });

  describe("GET /item/subitem/:id", () => {
    it("returns an option when valid id provided", async () => {
      const option = await prisma.menuItemOption.create({
        data: { name: "GET Test Option", priceDelta: 1.00, restaurantId: testRestaurantId },
      });

      const res = await request(app)
        .get(`/item/subitem/${option.id}`)
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("GET Test Option");

      await prisma.menuItemOption.delete({ where: { id: option.id } });
    });

    it("returns 404 for non-existent option id", async () => {
      const res = await request(app)
        .get("/item/subitem/999999")
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NotFound");
    });

    it("returns 400 for invalid id", async () => {
      const res = await request(app)
        .get("/item/subitem/notanumber")
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });

  describe("POST /item/subitem", () => {
    it("creates an option and returns 200", async () => {
      const res = await request(app)
        .post("/item/subitem")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`)
        .send({
          name: "New Option",
          priceDelta: 2.00,
          restaurantId: testRestaurantId,
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("id");
      expect(res.body.name).toBe("New Option");
      expect(res.body.priceDelta).toBe(2.00);

      if (res.body.id) {
        await prisma.menuItemOption.delete({ where: { id: res.body.id } });
      }
    });

    it("creates an option with menu items connected", async () => {
      const res = await request(app)
        .post("/item/subitem")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`)
        .send({
          name: "Connected Option",
          priceDelta: 1.50,
          restaurantId: testRestaurantId,
          menuItems: [testMenuItemId],
        });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Connected Option");

      if (res.body.id) {
        await prisma.menuItemOption.delete({ where: { id: res.body.id } });
      }
    });
  });

  describe("PUT /item/subitem", () => {
    it("updates an option and returns 200", async () => {
      const option = await prisma.menuItemOption.create({
        data: { name: "To Update", priceDelta: 0.50, restaurantId: testRestaurantId },
      });

      const res = await request(app)
        .put("/item/subitem")
        .set("authorization", `${ownerToken}`)
        .send({ id: option.id, name: "Updated Option", priceDelta: 1.50 });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Updated Option");
      expect(res.body.priceDelta).toBe(1.50);

      await prisma.menuItemOption.delete({ where: { id: option.id } });
    });

    it("returns 404 for non-existent option id", async () => {
      const res = await request(app)
        .put("/item/subitem")
        .set("authorization", `${ownerToken}`)
        .send({ id: 999999, name: "No Such Option", priceDelta: 0 });

      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NotFound");
    });
  });

  describe("DELETE /item/subitem/:id", () => {
    it("deletes an option and returns 204", async () => {
      const option = await prisma.menuItemOption.create({
        data: { name: "To Delete", priceDelta: 0, restaurantId: testRestaurantId },
      });

      const res = await request(app)
        .delete(`/item/subitem/${option.id}`)
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(204);

      const deleted = await prisma.menuItemOption.findUnique({ where: { id: option.id } });
      expect(deleted).toBeNull();
    });

    it("returns 400 for invalid id", async () => {
      const res = await request(app)
        .delete("/item/subitem/notanumber")
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });
});

// ============================================
// SUBGROUP (Option Group) CONTROLLER TESTS
// ============================================

describe("Subgroup HTTP controller tests", () => {
  let testRestaurantId: number;
  let testCategoryId: number;
  let testMenuItemId: number;
  let testOptionId: number;
  let testUserId: number;
  let ownerToken: string;

  beforeAll(async () => {
    await prisma.$connect();

    const restaurant = await prisma.restaurant.create({
      data: { name: "Subgroup Controller Test Restaurant", address: "456 Subgroup Ave" },
    });
    testRestaurantId = restaurant.id;

    const user = await prisma.user.create({
      data: {
        name: "Subgroup Test Owner",
        username: "subgroup_ctrl_owner_test",
        password: await bcrypt.hash("1234", 10),
        role: "OWNER",
        restaurantId: restaurant.id,
      },
    });
    testUserId = user.id;

    const loginRes = await request(app).post("/user/login").send({
      username: "subgroup_ctrl_owner_test",
      password: "1234",
    });
    ownerToken = loginRes.body.token;

    const category = await prisma.menuCategory.create({
      data: { name: "Subgroup Test Category", restaurantId: restaurant.id },
    });
    testCategoryId = category.id;

    const menuItem = await prisma.menuItem.create({
      data: {
        name: "Subgroup Test Item",
        description: "For subgroup controller tests",
        price: 8.00,
        categoryId: category.id,
        restaurantId: restaurant.id,
      },
    });
    testMenuItemId = menuItem.id;

    const option = await prisma.menuItemOption.create({
      data: { name: "Subgroup Test Option", priceDelta: 1.00, restaurantId: restaurant.id },
    });
    testOptionId = option.id;
  });

  afterAll(async () => {
    if (testOptionId) {
      await prisma.menuItemOption.delete({ where: { id: testOptionId } }).catch(() => {});
    }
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

  describe("GET /item/subgroup", () => {
    it("returns all option groups for a valid restaurant id", async () => {
      const res = await request(app)
        .get("/item/subgroup")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it("returns 400 for invalid restaurant id", async () => {
      const res = await request(app)
        .get("/item/subgroup")
        .set("restaurantid", "notanumber")
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });

  describe("POST /item/subgroup", () => {
    it("creates an option group and returns 200", async () => {
      const res = await request(app)
        .post("/item/subgroup")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`)
        .send({
          name: "New Group",
          required: true,
          multiple: false,
          restaurantId: testRestaurantId,
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("id");
      expect(res.body.name).toBe("New Group");
      expect(res.body.required).toBe(true);

      if (res.body.id) {
        await prisma.menuItemOptionGroup.delete({ where: { id: res.body.id } });
      }
    });

    it("creates an option group with options and menu items", async () => {
      const res = await request(app)
        .post("/item/subgroup")
        .set("restaurantid", String(testRestaurantId))
        .set("authorization", `${ownerToken}`)
        .send({
          name: "Connected Group",
          required: false,
          multiple: true,
          restaurantId: testRestaurantId,
          options: [testOptionId],
          menuItems: [testMenuItemId],
        });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Connected Group");
      expect(res.body.options.length).toBe(1);
      expect(res.body.menuItems.length).toBe(1);

      if (res.body.id) {
        await prisma.menuItemOptionGroup.delete({ where: { id: res.body.id } });
      }
    });
  });

  describe("PUT /item/subgroup", () => {
    it("updates an option group and returns 200", async () => {
      const group = await prisma.menuItemOptionGroup.create({
        data: {
          name: "To Update",
          required: true,
          multiple: false,
          restaurantId: testRestaurantId,
        },
      });

      const res = await request(app)
        .put("/item/subgroup")
        .set("authorization", `${ownerToken}`)
        .send({ id: group.id, name: "Updated Group", required: false });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Updated Group");
      expect(res.body.required).toBe(false);

      await prisma.menuItemOptionGroup.delete({ where: { id: group.id } });
    });

    it("returns 404 for non-existent group id", async () => {
      const res = await request(app)
        .put("/item/subgroup")
        .set("authorization", `${ownerToken}`)
        .send({ id: 999999, name: "No Such Group" });

      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NotFound");
    });
  });

  describe("DELETE /item/subgroup/:id", () => {
    it("deletes an option group and returns 204", async () => {
      const group = await prisma.menuItemOptionGroup.create({
        data: {
          name: "To Delete",
          required: false,
          multiple: false,
          restaurantId: testRestaurantId,
        },
      });

      const res = await request(app)
        .delete(`/item/subgroup/${group.id}`)
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(204);

      const deleted = await prisma.menuItemOptionGroup.findUnique({ where: { id: group.id } });
      expect(deleted).toBeNull();
    });

    it("returns 400 for invalid id", async () => {
      const res = await request(app)
        .delete("/item/subgroup/notanumber")
        .set("authorization", `${ownerToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });
});
