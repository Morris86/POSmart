import { prisma } from "../prisma/prisma.config";
import { RestaurantService } from "../src/services/RestaurantService";

const restaurantService = new RestaurantService();

describe("Restaurant service tests", () => {
  let restaurantId: number;
  let secondRestaurantId: number;

  beforeAll(async () => {
    await prisma.$connect();
  });

  afterAll(async () => {
    // Clean up created restaurants
    if (restaurantId) {
      await prisma.restaurant.delete({ where: { id: restaurantId } }).catch(() => {});
    }
    if (secondRestaurantId) {
      await prisma.restaurant.delete({ where: { id: secondRestaurantId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  describe("create - Create restaurant", () => {
    test("Can create a new restaurant with required fields", async () => {
      const restaurant = await restaurantService.create({
        name: "Test Restaurant",
        address: "123 Test Street",
      });
      restaurantId = restaurant.id;

      expect(restaurant).toBeDefined();
      expect(restaurant.name).toBe("Test Restaurant");
      expect(restaurant.address).toBe("123 Test Street");
    });

    test("Can create multiple restaurants", async () => {
      const restaurant = await restaurantService.create({
        name: "Second Restaurant",
        address: "456 Another Ave",
      });
      secondRestaurantId = restaurant.id;

      expect(restaurant).toBeDefined();
      expect(restaurant.id).not.toBe(restaurantId);
    });
  });

  describe("findById - Get restaurant by ID", () => {
    test("Can retrieve an existing restaurant by ID", async () => {
      const restaurant = await restaurantService.findById(restaurantId);

      expect(restaurant).toBeDefined();
      expect(restaurant?.id).toBe(restaurantId);
      expect(restaurant?.name).toBe("Test Restaurant");
    });

    test("Returns null for non-existent restaurant ID", async () => {
      const restaurant = await restaurantService.findById(999999);

      expect(restaurant).toBeNull();
    });
  });

  describe("findAll - Get all restaurants", () => {
    test("Can retrieve all restaurants", async () => {
      const restaurants = await restaurantService.findAll();

      expect(Array.isArray(restaurants)).toBe(true);
      expect(restaurants.length).toBeGreaterThanOrEqual(2);

      const names = restaurants.map(r => r.name);
      expect(names).toContain("Test Restaurant");
      expect(names).toContain("Second Restaurant");
    });
  });

  describe("update - Update restaurant", () => {
    test("Can update restaurant name", async () => {
      const updated = await restaurantService.update(restaurantId, {
        name: "Updated Restaurant Name",
      });

      expect(updated.name).toBe("Updated Restaurant Name");
      expect(updated.address).toBe("123 Test Street");
    });

    test("Can update restaurant address", async () => {
      const updated = await restaurantService.update(restaurantId, {
        address: "789 New Address Blvd",
      });

      expect(updated.address).toBe("789 New Address Blvd");
    });

    test("Can update multiple fields at once", async () => {
      const updated = await restaurantService.update(restaurantId, {
        name: "Final Restaurant Name",
        address: "Final Address",
      });

      expect(updated.name).toBe("Final Restaurant Name");
      expect(updated.address).toBe("Final Address");
    });
  });

  describe("getFullRestaurant - Get restaurant with all relations", () => {
    test("Can retrieve restaurant with all related data", async () => {
      const fullRestaurant = await restaurantService.getFullRestaurant(restaurantId);

      expect(fullRestaurant).toBeDefined();
      expect(fullRestaurant?.id).toBe(restaurantId);
      expect(fullRestaurant).toHaveProperty("users");
      expect(fullRestaurant).toHaveProperty("tables");
      expect(fullRestaurant).toHaveProperty("categories");
      expect(fullRestaurant).toHaveProperty("optionGroups");
      expect(fullRestaurant).toHaveProperty("options");
      expect(Array.isArray(fullRestaurant?.users)).toBe(true);
      expect(Array.isArray(fullRestaurant?.tables)).toBe(true);
      expect(Array.isArray(fullRestaurant?.categories)).toBe(true);
      expect(Array.isArray(fullRestaurant?.optionGroups)).toBe(true);
      expect(Array.isArray(fullRestaurant?.options)).toBe(true);
    });

    test("Returns null for non-existent restaurant", async () => {
      const fullRestaurant = await restaurantService.getFullRestaurant(999999);

      expect(fullRestaurant).toBeNull();
    });
  });

  describe("delete - Delete restaurant", () => {
    test("Can delete a restaurant", async () => {
      // Create a temporary restaurant to delete
      const tempRestaurant = await restaurantService.create({
        name: "Temporary Restaurant",
        address: "Temp Address",
      });

      await restaurantService.delete(tempRestaurant.id);

      const deleted = await restaurantService.findById(tempRestaurant.id);
      expect(deleted).toBeNull();
    });

    test("Deleting non-existent restaurant throws error", async () => {
      await expect(restaurantService.delete(999999)).rejects.toThrow();
    });
  });
});
