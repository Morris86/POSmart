import { prisma } from "../prisma/prisma.config";
import { TableService } from "../src/services/TableService";

const tableService = new TableService();

describe("Table service tests", () => {
  let restaurantId: number;
  let tableId: number;
  let secondTableId: number;

  beforeAll(async () => {
    await prisma.$connect();

    // Create a restaurant for all tests to use
    const restaurant = await prisma.restaurant.create({
      data: {
        name: "Table Test Restaurant",
        address: "789 Table St",
      },
    });
    restaurantId = restaurant.id;
  });

  afterAll(async () => {
    // Clean up in reverse order
    if (tableId) {
      await prisma.table.delete({ where: { id: tableId } }).catch(() => {});
    }
    if (secondTableId) {
      await prisma.table.delete({ where: { id: secondTableId } }).catch(() => {});
    }
    if (restaurantId) {
      await prisma.restaurant.delete({ where: { id: restaurantId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  describe("createTable - Create table", () => {
    test("Can create a table with required fields", async () => {
      const table = await tableService.createTable({
        number: 1,
        seats: 4,
        x: 100,
        y: 200,
        restaurantId: restaurantId,
      });
      tableId = table.id;

      expect(table).toBeDefined();
      expect(table.number).toBe(1);
      expect(table.seats).toBe(4);
      expect(table.x).toBe(100);
      expect(table.y).toBe(200);
      expect(table.status).toBe("AVAILABLE");
      expect(table.restaurantId).toBe(restaurantId);
    });

    test("Can create a table with custom status", async () => {
      const table = await tableService.createTable({
        number: 2,
        seats: 6,
        status: "OCCUPIED",
        x: 300,
        y: 400,
        restaurantId: restaurantId,
      });
      secondTableId = table.id;

      expect(table.status).toBe("OCCUPIED");
    });

    test("Can create a table with DIRTY status", async () => {
      const table = await tableService.createTable({
        number: 3,
        seats: 2,
        status: "DIRTY",
        x: 500,
        y: 600,
        restaurantId: restaurantId,
      });

      expect(table.status).toBe("DIRTY");

      // Clean up
      await prisma.table.delete({ where: { id: table.id } });
    });
  });

  describe("findById - Get table by ID", () => {
    test("Can retrieve an existing table by ID", async () => {
      const table = await tableService.findById(tableId);

      expect(table).toBeDefined();
      expect(table?.id).toBe(tableId);
      expect(table?.number).toBe(1);
    });

    test("Returns null for non-existent table ID", async () => {
      const table = await tableService.findById(999999);

      expect(table).toBeNull();
    });

    test("Returns table with orders included", async () => {
      const table = await tableService.findById(tableId);

      expect(table).toHaveProperty("orders");
      expect(Array.isArray(table?.orders)).toBe(true);
    });
  });

  describe("findAll - Get all tables", () => {
    test("Can retrieve all tables", async () => {
      const tables = await tableService.findAll();

      expect(Array.isArray(tables)).toBe(true);
      expect(tables.length).toBeGreaterThanOrEqual(2);

      const tableNumbers = tables.map(t => t.number);
      expect(tableNumbers).toContain(1);
      expect(tableNumbers).toContain(2);
    });

    test("All tables have orders property included", async () => {
      const tables = await tableService.findAll();

      tables.forEach(table => {
        expect(table).toHaveProperty("orders");
        expect(Array.isArray(table.orders)).toBe(true);
      });
    });
  });

  describe("updateTable - Update table", () => {
    test("Can update table number", async () => {
      const updated = await tableService.updateTable(tableId, {
        number: 10,
      });

      expect(updated.number).toBe(10);
    });

    test("Can update table seats", async () => {
      const updated = await tableService.updateTable(tableId, {
        seats: 8,
      });

      expect(updated.seats).toBe(8);
    });

    test("Can update table status to OCCUPIED", async () => {
      const updated = await tableService.updateTable(tableId, {
        status: "OCCUPIED",
      });

      expect(updated.status).toBe("OCCUPIED");
    });

    test("Can update table status to DIRTY", async () => {
      const updated = await tableService.updateTable(tableId, {
        status: "DIRTY",
      });

      expect(updated.status).toBe("DIRTY");
    });

    test("Can update table status to AVAILABLE", async () => {
      const updated = await tableService.updateTable(tableId, {
        status: "AVAILABLE",
      });

      expect(updated.status).toBe("AVAILABLE");
    });

    test("Can update table position", async () => {
      const updated = await tableService.updateTable(tableId, {
        x: 150,
        y: 250,
      });

      expect(updated.x).toBe(150);
      expect(updated.y).toBe(250);
    });

    test("Can update multiple fields at once", async () => {
      const updated = await tableService.updateTable(tableId, {
        number: 15,
        seats: 10,
        status: "OCCUPIED",
        x: 200,
        y: 300,
      });

      expect(updated.number).toBe(15);
      expect(updated.seats).toBe(10);
      expect(updated.status).toBe("OCCUPIED");
      expect(updated.x).toBe(200);
      expect(updated.y).toBe(300);
    });
  });

  describe("deleteTable - Delete table", () => {
    test("Can delete a table", async () => {
      // Create a temporary table to delete
      const tempTable = await tableService.createTable({
        number: 99,
        seats: 2,
        x: 0,
        y: 0,
        restaurantId: restaurantId,
      });

      await tableService.deleteTable(tempTable.id);

      const deleted = await tableService.findById(tempTable.id);
      expect(deleted).toBeNull();
    });

    test("Deleting non-existent table throws error", async () => {
      await expect(tableService.deleteTable(999999)).rejects.toThrow();
    });
  });

  describe("Integration tests - Table workflow", () => {
    test("Full table lifecycle: create, update status through meal, clean", async () => {
      // Create a new table
      const table = await tableService.createTable({
        number: 50,
        seats: 4,
        x: 100,
        y: 100,
        restaurantId: restaurantId,
      });

      expect(table.status).toBe("AVAILABLE");

      // Guests arrive - mark as occupied
      const occupied = await tableService.updateTable(table.id, {
        status: "OCCUPIED",
      });
      expect(occupied.status).toBe("OCCUPIED");

      // Guests leave - mark as dirty
      const dirty = await tableService.updateTable(table.id, {
        status: "DIRTY",
      });
      expect(dirty.status).toBe("DIRTY");

      // Table cleaned - mark as available
      const available = await tableService.updateTable(table.id, {
        status: "AVAILABLE",
      });
      expect(available.status).toBe("AVAILABLE");

      // Clean up
      await tableService.deleteTable(table.id);
    });
  });
});
