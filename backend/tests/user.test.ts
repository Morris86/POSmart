import { prisma } from "../prisma/prisma.config";
import { UserService } from "../src/services/UserService";

const userService = new UserService();

describe("User service tests", () => {
  let restaurantId: number;
  let userId: number;
  let secondUserId: number;

  beforeAll(async () => {
    await prisma.$connect();

    // Create a restaurant for all tests to use
    const restaurant = await prisma.restaurant.create({
      data: {
        name: "User Test Restaurant",
        address: "321 User Ave",
      },
    });
    restaurantId = restaurant.id;
  });

  afterAll(async () => {
    // Clean up in reverse order
    if (userId) {
      await prisma.user.delete({ where: { id: userId } }).catch(() => {});
    }
    if (secondUserId) {
      await prisma.user.delete({ where: { id: secondUserId } }).catch(() => {});
    }
    if (restaurantId) {
      await prisma.restaurant.delete({ where: { id: restaurantId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  describe("createUser - Create user", () => {
    test("Can create a user with OWNER role", async () => {
      const user = await userService.createUser({
        name: "John Owner",
        username: "johnowner",
        password: "password123",
        role: "OWNER",
        restaurantId: restaurantId,
      });
      userId = user.id;

      expect(user).toBeDefined();
      expect(user.name).toBe("John Owner");
      expect(user.username).toBe("johnowner");
      expect(user.role).toBe("OWNER");
      expect(user.restaurantId).toBe(restaurantId);
    });

    test("Can create a user with SERVER role", async () => {
      const user = await userService.createUser({
        name: "Jane Server",
        username: "janeserver",
        password: "password456",
        role: "SERVER",
        restaurantId: restaurantId,
      });
      secondUserId = user.id;

      expect(user.role).toBe("SERVER");
    });
  });

  describe("findById - Get user by ID", () => {
    test("Can retrieve an existing user by ID", async () => {
      const user = await userService.findById(userId);

      expect(user).toBeDefined();
      expect(user?.id).toBe(userId);
      expect(user?.name).toBe("John Owner");
    });

    test("Returns null for non-existent user ID", async () => {
      const user = await userService.findById(999999);

      expect(user).toBeNull();
    });

    test("Returns user with orders included", async () => {
      const user = await userService.findById(userId);

      expect(user).toHaveProperty("orders");
      expect(Array.isArray(user?.orders)).toBe(true);
    });

    test("Returns user with restaurant included", async () => {
      const user = await userService.findById(userId);

      expect(user).toHaveProperty("restaurant");
      expect(user?.restaurant?.id).toBe(restaurantId);
    });
  });

  describe("findAll - Get all users", () => {
    test("Can retrieve all users", async () => {
      const users = await userService.findAll();

      expect(Array.isArray(users)).toBe(true);
      expect(users.length).toBeGreaterThanOrEqual(2);

      const usernames = users.map(u => u.username);
      expect(usernames).toContain("johnowner");
      expect(usernames).toContain("janeserver");
    });

    test("All users have orders and restaurant included", async () => {
      const users = await userService.findAll();

      users.forEach(user => {
        expect(user).toHaveProperty("orders");
        expect(user).toHaveProperty("restaurant");
        expect(Array.isArray(user.orders)).toBe(true);
      });
    });
  });

  describe("updateUser - Update user", () => {
    test("Can update user name", async () => {
      const updated = await userService.updateUser(userId, {
        name: "John Updated Owner",
      });

      expect(updated.name).toBe("John Updated Owner");
    });

    test("Can update username", async () => {
      const updated = await userService.updateUser(userId, {
        username: "johnupdated",
      });

      expect(updated.username).toBe("johnupdated");
    });

    test("Can update password", async () => {
      const updated = await userService.updateUser(userId, {
        password: "newpassword789",
      });

      expect(updated.password).toBe("newpassword789");
    });

    test("Can update user role from OWNER to SERVER", async () => {
      const updated = await userService.updateUser(userId, {
        role: "SERVER",
      });

      expect(updated.role).toBe("SERVER");
    });

    test("Can update user role from SERVER to OWNER", async () => {
      const updated = await userService.updateUser(userId, {
        role: "OWNER",
      });

      expect(updated.role).toBe("OWNER");
    });

    test("Can update multiple fields at once", async () => {
      const updated = await userService.updateUser(userId, {
        name: "Final Owner Name",
        username: "finalowner",
        role: "OWNER",
      });

      expect(updated.name).toBe("Final Owner Name");
      expect(updated.username).toBe("finalowner");
      expect(updated.role).toBe("OWNER");
    });
  });

  describe("deleteUser - Delete user", () => {
    test("Can delete a user", async () => {
      // Create a temporary user to delete
      const tempUser = await userService.createUser({
        name: "Temp User",
        username: "tempuser",
        password: "temppass",
        role: "SERVER",
        restaurantId: restaurantId,
      });

      await userService.deleteUser(tempUser.id);

      const deleted = await userService.findById(tempUser.id);
      expect(deleted).toBeNull();
    });

    test("Deleting non-existent user throws error", async () => {
      await expect(userService.deleteUser(999999)).rejects.toThrow();
    });
  });

  describe("Integration tests - User workflow", () => {
    test("Full user lifecycle: create, update role, verify access", async () => {
      // Clean up leftover data from any previous failed run
      const existing = await prisma.user.findUnique({ where: { username: "newemployee" } });
      if (existing) await prisma.user.delete({ where: { id: existing.id } });

      // Create a new server user
      const user = await userService.createUser({
        name: "New Employee",
        username: "newemployee",
        password: "emp123",
        role: "SERVER",
        restaurantId: restaurantId,
      });

      expect(user.role).toBe("SERVER");

      // Promote to owner
      const promoted = await userService.updateUser(user.id, {
        role: "OWNER",
      });
      expect(promoted.role).toBe("OWNER");

      // Verify user can be found
      const found = await userService.findById(user.id);
      expect(found?.role).toBe("OWNER");

      // Clean up
      await userService.deleteUser(user.id);
    });
  });
});
