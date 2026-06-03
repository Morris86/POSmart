import request from "supertest";
import bcrypt from 'bcrypt';
import { prisma } from "../prisma/prisma.config";
import { app } from "../src/index";

describe("Layout controller tests", () => {
  let testRestaurantId: number;
  let ownerUserId: number;
  let serverUserId: number;
  let ownerToken: string;
  let serverToken: string;
  let tableId: number;

  beforeAll(async () => {
    await prisma.$connect();

    const restaurant = await prisma.restaurant.create({
      data: { name: "Layout Test Restaurant", address: "100 Layout Ave" },
    });
    testRestaurantId = restaurant.id;

    const owner = await prisma.user.create({
      data: {
        name: "Layout Owner",
        username: "layout_test_owner",
        password: await bcrypt.hash("1234", 10),
        role: "OWNER",
        restaurantId: restaurant.id,
      },
    });
    ownerUserId = owner.id;

    const ownerLogin = await request(app).post("/user/login").send({
      username: "layout_test_owner",
      password: "1234",
    });
    ownerToken = ownerLogin.body.token;

    const server = await prisma.user.create({
      data: {
        name: "Layout Server",
        username: "layout_test_server",
        password: await bcrypt.hash("1234", 10),
        role: "SERVER",
        restaurantId: restaurant.id,
      },
    });
    serverUserId = server.id;

    const serverLogin = await request(app).post("/user/login").send({
      username: "layout_test_server",
      password: "1234",
    });
    serverToken = serverLogin.body.token;
  });

  afterAll(async () => {
    if (tableId) {
      await prisma.table.delete({ where: { id: tableId } }).catch(() => {});
    }
    if (serverUserId) {
      await prisma.user.delete({ where: { id: serverUserId } }).catch(() => {});
    }
    if (ownerUserId) {
      await prisma.user.delete({ where: { id: ownerUserId } }).catch(() => {});
    }
    if (testRestaurantId) {
      await prisma.restaurant.delete({ where: { id: testRestaurantId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  describe("Unauthenticated requests", () => {
    it("returns 401 without a token", async () => {
      const res = await request(app).get("/layout/all");
      expect(res.status).toBe(401);
    });
  });

  describe("POST /layout/change", () => {
    it("creates a table with position and returns 201", async () => {
      const res = await request(app)
        .post("/layout/change")
        .set("authorization", ownerToken)
        .set("restaurantid", String(testRestaurantId))
        .send({ number: 1, seats: 4, x: 100.5, y: 200.5 });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("id");
      expect(res.body.number).toBe(1);
      expect(res.body.seats).toBe(4);
      expect(res.body.x).toBe(100.5);
      expect(res.body.y).toBe(200.5);
      expect(res.body.status).toBe("AVAILABLE");
      expect(res.body.restaurantId).toBe(testRestaurantId);
      tableId = res.body.id;
    });

    it("SERVER role gets 403", async () => {
      const res = await request(app)
        .post("/layout/change")
        .set("authorization", serverToken)
        .set("restaurantid", String(testRestaurantId))
        .send({ number: 99, seats: 2, x: 0, y: 0 });

      expect(res.status).toBe(403);
    });
  });

  describe("GET /layout/all", () => {
    it("returns all tables for the restaurant with x and y", async () => {
      const res = await request(app)
        .get("/layout/all")
        .set("authorization", ownerToken)
        .set("restaurantid", String(testRestaurantId));

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);

      const table = res.body.find((t: any) => t.id === tableId);
      expect(table).toBeDefined();
      expect(table.x).toBe(100.5);
      expect(table.y).toBe(200.5);
    });
  });

  describe("GET /layout/change/:id", () => {
    it("returns a single table with position data", async () => {
      const res = await request(app)
        .get(`/layout/change/${tableId}`)
        .set("authorization", ownerToken);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe(tableId);
      expect(res.body.x).toBe(100.5);
      expect(res.body.y).toBe(200.5);
    });

    it("returns 404 for non-existent table", async () => {
      const res = await request(app)
        .get("/layout/change/999999")
        .set("authorization", ownerToken);

      expect(res.status).toBe(404);
    });
  });

  describe("PUT /layout/change", () => {
    it("updates table position and returns 200", async () => {
      const res = await request(app)
        .put("/layout/change")
        .set("authorization", ownerToken)
        .send({ id: tableId, x: 300, y: 400, status: "OCCUPIED" });

      expect(res.status).toBe(200);
      expect(res.body.x).toBe(300);
      expect(res.body.y).toBe(400);
      expect(res.body.status).toBe("OCCUPIED");
    });

    it("returns 404 for non-existent table", async () => {
      const res = await request(app)
        .put("/layout/change")
        .set("authorization", ownerToken)
        .send({ id: 999999, x: 0, y: 0 });

      expect(res.status).toBe(404);
    });
  });

  describe("DELETE /layout/change/:id", () => {
    it("SERVER role gets 403", async () => {
      const res = await request(app)
        .delete(`/layout/change/${tableId}`)
        .set("authorization", serverToken);

      expect(res.status).toBe(403);
    });

    it("deletes a table and returns 204", async () => {
      const res = await request(app)
        .delete(`/layout/change/${tableId}`)
        .set("authorization", ownerToken);

      expect(res.status).toBe(204);
      tableId = 0; // prevent afterAll cleanup attempt
    });
  });
});
