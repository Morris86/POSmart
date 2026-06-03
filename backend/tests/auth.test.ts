import request from "supertest";
import { app } from "../src/index";
import { prisma } from "../prisma/prisma.config";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";

describe("Authentication tests", () => {
  let restaurantId: number;
  let registeredUserId: number;

  beforeAll(async () => {
    await prisma.$connect();

    // Create a restaurant for FK reference
    const restaurant = await prisma.restaurant.create({
      data: { name: "Auth Test Restaurant", address: "456 Auth St" },
    });
    restaurantId = restaurant.id;
  });

  afterAll(async () => {
    // Clean up users created during tests
    await prisma.user
      .deleteMany({ where: { restaurantId } })
      .catch(() => { });

    await prisma.restaurant
      .delete({ where: { id: restaurantId } })
      .catch(() => { });

    await prisma.$disconnect();
  });

  // ─── Registration ───

  describe("POST /user/register", () => {
    test("registers a new user and returns user + token", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Alice",
          username: "alice_auth_test",
          password: "1234",
          role: "SERVER",
        });

      expect(res.status).toBe(201);
      expect(res.body.user).toBeDefined();
      expect(res.body.token).toBeDefined();
      expect(res.body.user.username).toBe("alice_auth_test");
      expect(res.body.user.role).toBe("SERVER");

      registeredUserId = res.body.user.id;

      // Token should be a valid JWT
      const decoded = jwt.verify(res.body.token, JWT_SECRET) as any;
      expect(decoded.id).toBe(res.body.user.id);
      expect(decoded.username).toBe("alice_auth_test");
      expect(decoded.role).toBe("SERVER");
    });

    test("rejects registration with missing fields", async () => {
      const res = await request(app)
        .post("/user/register")
        .send({
          name: "Bob",
          // missing username, password, role
        });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });

    test("rejects password that is not a 4-digit code", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Bob",
          username: "bob_auth_test",
          password: "abcd",
          role: "SERVER",
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/4-digit/);
    });

    test("rejects password that is too long", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Bob",
          username: "bob_auth_test",
          password: "12345",
          role: "SERVER",
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/4-digit/);
    });

    test("rejects duplicate username", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Alice Clone",
          username: "alice_auth_test",
          password: "5678",
          role: "SERVER",
        });

      expect(res.status).toBe(409);
      expect(res.body.code).toBe("Conflict");
    });

    test("stores password as a bcrypt hash, not plaintext", async () => {
      const dbUser = await prisma.user.findUnique({
        where: { username: "alice_auth_test" },
      });

      expect(dbUser).not.toBeNull();
      expect(dbUser!.password).not.toBe("1234");
      expect(dbUser!.password).toMatch(/^\$2[aby]\$/); // bcrypt hash prefix
      const isValid = await bcrypt.compare("1234", dbUser!.password);
      expect(isValid).toBe(true);
    });
  });

  // ─── Login ───

  describe("POST /user/login", () => {
    test("logs in with correct credentials and returns token", async () => {
      const res = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });

      expect(res.status).toBe(200);
      expect(res.body.user).toBeDefined();
      expect(res.body.token).toBeDefined();
      expect(res.body.user.username).toBe("alice_auth_test");

      // Verify token payload
      const decoded = jwt.verify(res.body.token, JWT_SECRET) as any;
      expect(decoded.id).toBe(res.body.user.id);
      expect(decoded.username).toBe("alice_auth_test");
    });

    test("rejects login with wrong password", async () => {
      const res = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "0000",
      });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe("Unauthorized");
    });

    test("rejects login with non-existent username", async () => {
      const res = await request(app).post("/user/login").send({
        username: "no_such_user",
        password: "1234",
      });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe("Unauthorized");
    });

    test("rejects login with missing fields", async () => {
      const res = await request(app).post("/user/login").send({});

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });

  // ─── Logout ───

  describe("POST /user/logout", () => {
    test("returns success message", async () => {
      const res = await request(app).post("/user/logout").send();

      expect(res.status).toBe(200);
      expect(res.body.message).toBe("logged out");
    });
  });

  // ─── Auth Middleware ───

  describe("authenticateToken middleware", () => {
    let validToken: string;

    beforeAll(async () => {
      // Get a valid token via login
      const loginRes = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });
      validToken = loginRes.body.token;
    });

    test("valid token is accepted by jwt.verify", () => {
      const decoded = jwt.verify(validToken, JWT_SECRET) as any;
      expect(decoded.id).toBeDefined();
      expect(decoded.username).toBe("alice_auth_test");
      expect(decoded.role).toBe("SERVER");
    });

    test("expired token is rejected by jwt.verify", () => {
      const expiredToken = jwt.sign(
        { id: 1, username: "test", role: "SERVER" },
        JWT_SECRET,
        { expiresIn: "0s" }
      );

      expect(() => jwt.verify(expiredToken, JWT_SECRET)).toThrow();
    });

    test("token signed with wrong secret is rejected", () => {
      const badToken = jwt.sign(
        { id: 1, username: "test", role: "SERVER" },
        "wrong-secret",
        { expiresIn: "1h" }
      );

      expect(() => jwt.verify(badToken, JWT_SECRET)).toThrow();
    });

    test("malformed token is rejected by jwt.verify", () => {
      expect(() => jwt.verify("not.a.token", JWT_SECRET)).toThrow();
    });
  });

  // ─── Delete by Code ───

  describe("DELETE /user/delete", () => {
    let deleteUserId: number;
    let deleteUserToken: string;

    beforeAll(async () => {
      // Create a user to delete
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "DeleteMe",
          username: "delete_me_auth_test",
          password: "9999",
          role: "SERVER",
        });
      deleteUserId = res.body.user.id;
      deleteUserToken = res.body.token;
    });

    test("rejects delete without auth token", async () => {
      const res = await request(app).delete("/user/delete").send({
        username: "delete_me_auth_test",
        password: "9999",
      });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe("Unauthorized");
    });

    test("rejects delete with wrong password", async () => {
      const res = await request(app)
        .delete("/user/delete")
        .set("Authorization", deleteUserToken)
        .send({
          username: "delete_me_auth_test",
          password: "0000",
        });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe("Unauthorized");
    });

    test("rejects delete with missing fields", async () => {
      const res = await request(app)
        .delete("/user/delete")
        .set("Authorization", deleteUserToken)
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });

    test("deletes user with correct credentials", async () => {
      const res = await request(app)
        .delete("/user/delete")
        .set("Authorization", deleteUserToken)
        .send({
          username: "delete_me_auth_test",
          password: "9999",
        });

      expect(res.status).toBe(204);

      // Verify user is actually deleted
      const user = await prisma.user.findUnique({
        where: { id: deleteUserId },
      });
      expect(user).toBeNull();
    });
  });

  // ─── Token Expiry ───

  describe("JWT token properties", () => {
    test("token expires in 8 hours", async () => {
      const res = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });

      const decoded = jwt.decode(res.body.token) as any;
      const expiresIn = decoded.exp - decoded.iat;
      expect(expiresIn).toBe(8 * 60 * 60); // 28800 seconds
    });
  });

  // ─── Password Not Exposed ───

  describe("password not exposed in responses", () => {
    test("register response does not include password", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "NoPassExpose",
          username: "no_pass_expose_test",
          password: "1111",
          role: "SERVER",
        });

      expect(res.status).toBe(201);
      expect(res.body.user.password).toBeUndefined();
    });

    test("login response does not include password", async () => {
      const res = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });

      expect(res.status).toBe(200);
      expect(res.body.user.password).toBeUndefined();
    });

    test("GET /user/:id does not include password", async () => {
      const loginRes = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });

      const res = await request(app)
        .get(`/user/${registeredUserId}`)
        .set("Authorization", loginRes.body.token);

      expect(res.status).toBe(200);
      expect(res.body.password).toBeUndefined();
    });

    test("GET /user/all does not include passwords", async () => {
      const loginRes = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });

      const res = await request(app)
        .get("/user/all")
        .set("Authorization", loginRes.body.token);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      for (const user of res.body) {
        expect(user.password).toBeUndefined();
      }
    });
  });

  // ─── Protected Routes Require Auth ───

  describe("protected routes require authentication", () => {
    let validToken: string;

    beforeAll(async () => {
      const loginRes = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });
      validToken = loginRes.body.token;
    });

    test("GET /user/:id rejects request without token", async () => {
      const res = await request(app).get(`/user/${registeredUserId}`);

      expect(res.status).toBe(401);
      expect(res.body.code).toBe("Unauthorized");
    });

    test("GET /user/:id accepts request with valid token", async () => {
      const res = await request(app)
        .get(`/user/${registeredUserId}`)
        .set("Authorization", validToken);

      expect(res.status).toBe(200);
      expect(res.body.username).toBe("alice_auth_test");
    });

    test("GET /user/all rejects request without token", async () => {
      const res = await request(app).get("/user/all");

      expect(res.status).toBe(401);
      expect(res.body.code).toBe("Unauthorized");
    });

    test("GET /user/all accepts request with valid token", async () => {
      const res = await request(app)
        .get("/user/all")
        .set("Authorization", validToken);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    test("PUT /user/ rejects request without token", async () => {
      const res = await request(app).put("/user/").send({
        id: registeredUserId,
        name: "Hacked Name",
      });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe("Unauthorized");
    });

    test("PUT /user/ accepts request with valid token", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", validToken)
        .send({ id: registeredUserId, name: "Updated Alice" });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Updated Alice");
    });

    test("DELETE /user/ rejects request without token", async () => {
      const res = await request(app).delete("/user/").send({
        id: registeredUserId,
      });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe("Unauthorized");
    });

    test("protected route rejects expired token", async () => {
      const expiredToken = jwt.sign(
        { id: registeredUserId, username: "alice_auth_test", role: "SERVER" },
        JWT_SECRET,
        { expiresIn: "0s" }
      );

      const res = await request(app)
        .get(`/user/${registeredUserId}`)
        .set("Authorization", expiredToken);

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("Forbidden");
    });

    test("protected route rejects token signed with wrong secret", async () => {
      const badToken = jwt.sign(
        { id: registeredUserId, username: "alice_auth_test", role: "SERVER" },
        "wrong-secret",
        { expiresIn: "1h" }
      );

      const res = await request(app)
        .get(`/user/${registeredUserId}`)
        .set("Authorization", badToken);

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("Forbidden");
    });
  });

  // ─── Authorization / IDOR ───

  describe("authorization and IDOR protection", () => {
    let userAId: number;
    let userAToken: string;
    let userBId: number;
    let userBToken: string;

    beforeAll(async () => {
      const resA = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "User A",
          username: "idor_user_a",
          password: "1111",
          role: "SERVER",
        });
      userAId = resA.body.user.id;
      userAToken = resA.body.token;

      const resB = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "User B",
          username: "idor_user_b",
          password: "2222",
          role: "SERVER",
        });
      userBId = resB.body.user.id;
      userBToken = resB.body.token;
    });

    afterAll(async () => {
      await prisma.user
        .deleteMany({ where: { username: { in: ["idor_user_a", "idor_user_b"] } } })
        .catch(() => { });
    });

    test("user cannot update another user's account (IDOR on PUT /user/)", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", userAToken)
        .send({ id: userBId, name: "Hacked by A" });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("Forbidden");
    });

    test("user can update their own account", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", userAToken)
        .send({ id: userAId, name: "Updated User A" });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Updated User A");
    });

    test("SERVER user cannot escalate their own role to OWNER", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", userAToken)
        .send({ id: userAId, role: "OWNER" });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("Forbidden");
    });

    test("SERVER user cannot change another user's role", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", userAToken)
        .send({ id: userBId, role: "OWNER" });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("Forbidden");
    });

    test("user cannot delete another user's account (IDOR on DELETE /user/)", async () => {
      const res = await request(app)
        .delete("/user/")
        .set("Authorization", userAToken)
        .send({ id: userBId });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("Forbidden");
    });

    test("DELETE /user/delete rejects cross-user deletion via delete_by_code", async () => {
      const res = await request(app)
        .delete("/user/delete")
        .set("Authorization", userAToken)
        .send({ username: "idor_user_b", password: "2222" });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("Forbidden");
    });

    test("PUT /user/ rejects non-4-digit password update", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", userAToken)
        .send({ id: userAId, password: "hunter2" });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/4-digit/);
    });

    test("PUT /user/ rejects password that is too short", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", userAToken)
        .send({ id: userAId, password: "123" });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/4-digit/);
    });

    test("PUT /user/ rejects password that is too long", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", userAToken)
        .send({ id: userAId, password: "12345" });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/4-digit/);
    });

    test("PUT /user/ accepts valid 4-digit password update and new password works", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", userAToken)
        .send({ id: userAId, password: "3333" });

      expect(res.status).toBe(200);
      expect(res.body.password).toBeUndefined();

      const loginRes = await request(app).post("/user/login").send({
        username: "idor_user_a",
        password: "3333",
      });
      expect(loginRes.status).toBe(200);
    });

    test("updated password is stored as bcrypt hash, not plaintext", async () => {
      const dbUser = await prisma.user.findUnique({
        where: { username: "idor_user_a" },
      });
      expect(dbUser!.password).not.toBe("3333");
      expect(dbUser!.password).toMatch(/^\$2[aby]\$/);
      const isValid = await bcrypt.compare("3333", dbUser!.password);
      expect(isValid).toBe(true);
    });
  });

  // ─── GET /user/:id Edge Cases ───

  describe("GET /user/:id", () => {
    test("returns 404 for non-existent user", async () => {
      const loginRes = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });

      const res = await request(app)
        .get("/user/999999")
        .set("Authorization", loginRes.body.token);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NotFound");
    });

    test("returns 400 for non-numeric id", async () => {
      const loginRes = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });

      const res = await request(app)
        .get("/user/abc")
        .set("Authorization", loginRes.body.token);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });

  // ─── PUT /user/ Edge Cases ───

  describe("PUT /user/", () => {
    test("non-OWNER cannot update a different user's id (IDOR blocks before 404)", async () => {
      const loginRes = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });

      const res = await request(app)
        .put("/user/")
        .set("Authorization", loginRes.body.token)
        .send({ id: 999999, name: "Ghost" });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("Forbidden");
    });

    test("returns 400 for missing id", async () => {
      const loginRes = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });

      const res = await request(app)
        .put("/user/")
        .set("Authorization", loginRes.body.token)
        .send({ name: "No ID" });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
    });
  });

  // ─── Registration Edge Cases ───

  describe("POST /user/register edge cases", () => {
    test("rejects registration with empty string password", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Empty Pass",
          username: "empty_pass_test",
          password: "",
          role: "SERVER",
        });

      expect(res.status).toBe(400);
    });

    test("rejects registration with non-existent restaurantId", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", "999999")
        .send({
          name: "Bad Restaurant",
          username: "bad_restaurant_test",
          password: "1234",
          role: "SERVER",
        });

      expect(res.status).not.toBe(201);
    });

    test("registration ignores invalid role in body and creates SERVER", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Bad Role",
          username: "bad_role_test",
          password: "1234",
          role: "ADMIN",
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe("SERVER");

      await prisma.user.delete({ where: { username: "bad_role_test" } }).catch(() => {});
    });

    test("registration ignores role=SUPERUSER in body and creates SERVER", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Super",
          username: "super_role_test",
          password: "1234",
          role: "SUPERUSER",
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe("SERVER");

      await prisma.user.delete({ where: { username: "super_role_test" } }).catch(() => {});
    });
  });

  // ─── Timing-safe login ───

  describe("login timing-safe behavior", () => {
    test("non-existent username returns same 401 response as wrong password", async () => {
      const [noUserRes, wrongPassRes] = await Promise.all([
        request(app).post("/user/login").send({
          username: "definitely_does_not_exist_xyz",
          password: "1234",
        }),
        request(app).post("/user/login").send({
          username: "alice_auth_test",
          password: "9999",
        }),
      ]);

      expect(noUserRes.status).toBe(401);
      expect(wrongPassRes.status).toBe(401);
      expect(noUserRes.body.code).toBe("Unauthorized");
      expect(wrongPassRes.body.code).toBe("Unauthorized");
      expect(noUserRes.body.message).toBe(wrongPassRes.body.message);
    });
  });

  // ─── Username uniqueness on update ───

  describe("PUT /user/ username uniqueness", () => {
    let userXId: number;
    let userXToken: string;
    let userYId: number;

    beforeAll(async () => {
      const [resX, resY] = await Promise.all([
        request(app)
          .post("/user/register")
          .set("restaurantid", String(restaurantId))
          .send({
            name: "User X",
            username: "unique_x_test",
            password: "1111",
            role: "SERVER",
          }),
        request(app)
          .post("/user/register")
          .set("restaurantid", String(restaurantId))
          .send({
            name: "User Y",
            username: "unique_y_test",
            password: "2222",
            role: "SERVER",
          }),
      ]);
      userXId = resX.body.user.id;
      userXToken = resX.body.token;
      userYId = resY.body.user.id;
    });

    afterAll(async () => {
      await prisma.user
        .deleteMany({ where: { username: { in: ["unique_x_test", "unique_y_test"] } } })
        .catch(() => { });
    });

    test("updating username to an already-taken value returns 409, not 500", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", userXToken)
        .send({ id: userXId, username: "unique_y_test" });

      expect(res.status).toBe(409);
      expect(res.body.code).toBe("Conflict");
    });
  });

  // ─── Stale JWT / deleted account protection ───

  describe("stale JWT protection", () => {
    let ownerToken: string;
    let serverId: number;

    beforeAll(async () => {
      await prisma.user.create({
        data: {
          name: "Stale Owner",
          username: "stale_owner_test",
          password: await bcrypt.hash("1111", 10),
          role: "OWNER",
          restaurantId,
        },
      });
      const ownerLoginRes = await request(app).post("/user/login").send({
        username: "stale_owner_test",
        password: "1111",
      });
      ownerToken = ownerLoginRes.body.token;

      const serverRes = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Stale Server",
          username: "stale_server_test",
          password: "2222",
          role: "SERVER",
        });
      serverId = serverRes.body.user.id;
    });

    afterAll(async () => {
      await prisma.user
        .deleteMany({ where: { username: { in: ["stale_owner_test", "stale_server_test"] } } })
        .catch(() => { });
    });

    test("deleted user's token is rejected immediately (401)", async () => {
      const regRes = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "To Be Deleted",
          username: "deleted_user_token_test",
          password: "3333",
          role: "SERVER",
        });
      const deletedToken = regRes.body.token;
      const deletedId = regRes.body.user.id;

      await prisma.user.delete({ where: { id: deletedId } });

      const res = await request(app)
        .get("/user/all")
        .set("Authorization", deletedToken);

      expect(res.status).toBe(401);
      expect(res.body.code).toBe("Unauthorized");
    });

    test("demoted OWNER's token loses OWNER privileges immediately", async () => {
      await prisma.user.update({
        where: { username: "stale_owner_test" },
        data: { role: "SERVER" },
      });

      const res = await request(app)
        .put("/user/")
        .set("Authorization", ownerToken)
        .send({ id: serverId, name: "Hacked by demoted owner" });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("Forbidden");
    });
  });

  // ─── Cross-restaurant (tenant) isolation ───

  describe("cross-restaurant tenant isolation", () => {
    let otherRestaurantId: number;
    let otherUserId: number;
    let aliceToken: string;

    beforeAll(async () => {
      const loginRes = await request(app).post("/user/login").send({
        username: "alice_auth_test",
        password: "1234",
      });
      aliceToken = loginRes.body.token;

      const otherRestaurant = await prisma.restaurant.create({
        data: { name: "Other Restaurant", address: "789 Other St" },
      });
      otherRestaurantId = otherRestaurant.id;

      const otherUser = await prisma.user.create({
        data: {
          name: "Other User",
          username: "other_restaurant_user_test",
          password: await bcrypt.hash("4444", 10),
          role: "SERVER",
          restaurantId: otherRestaurantId,
        },
      });
      otherUserId = otherUser.id;
    });

    afterAll(async () => {
      await prisma.user
        .deleteMany({ where: { restaurantId: otherRestaurantId } })
        .catch(() => { });
      await prisma.restaurant
        .delete({ where: { id: otherRestaurantId } })
        .catch(() => { });
    });

    test("GET /user/:id returns 404 for user in a different restaurant", async () => {
      const res = await request(app)
        .get(`/user/${otherUserId}`)
        .set("Authorization", aliceToken);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe("NotFound");
    });

    test("GET /user/all does not expose users from other restaurants", async () => {
      const res = await request(app)
        .get("/user/all")
        .set("Authorization", aliceToken);

      expect(res.status).toBe(200);
      const usernames = res.body.map((u: any) => u.username);
      expect(usernames).not.toContain("other_restaurant_user_test");
    });

    test("PUT /user/ cannot update a user from another restaurant", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", aliceToken)
        .send({ id: otherUserId, name: "Cross-tenant hack" });

      expect([403, 404]).toContain(res.status);
    });

    test("PUT /user/ cannot change restaurantId", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", aliceToken)
        .send({ id: registeredUserId, restaurantId: otherRestaurantId });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
      expect(res.body.message).toMatch(/restaurantId/);
    });
  });

  // ─── OWNER role-update validation ───

  describe("OWNER cannot set an invalid role", () => {
    let ownerToken2: string;
    let targetId: number;

    beforeAll(async () => {
      await prisma.user.create({
        data: {
          name: "Role Validator Owner",
          username: "role_val_owner_test",
          password: await bcrypt.hash("5555", 10),
          role: "OWNER",
          restaurantId,
        },
      });
      const ownerLoginRes = await request(app).post("/user/login").send({
        username: "role_val_owner_test",
        password: "5555",
      });
      ownerToken2 = ownerLoginRes.body.token;

      const targetRes = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Role Target",
          username: "role_val_target_test",
          password: "6666",
          role: "SERVER",
        });
      targetId = targetRes.body.user.id;
    });

    afterAll(async () => {
      await prisma.user
        .deleteMany({
          where: { username: { in: ["role_val_owner_test", "role_val_target_test"] } },
        })
        .catch(() => { });
    });

    test("OWNER cannot set role to an arbitrary string", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", ownerToken2)
        .send({ id: targetId, role: "SUPERUSER" });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe("BadRequest");
      expect(res.body.message).toMatch(/role/i);
    });

    test("OWNER can set role to a valid value", async () => {
      const res = await request(app)
        .put("/user/")
        .set("Authorization", ownerToken2)
        .send({ id: targetId, role: "OWNER" });

      expect(res.status).toBe(200);
      expect(res.body.role).toBe("OWNER");
    });
  });

  // ─── OWNER self-registration protection ───

  describe("OWNER self-registration via public endpoint is rejected", () => {
    test("register with role=OWNER in body is ignored — user is created as SERVER", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Rogue Owner",
          username: "rogue_owner_reg_test",
          password: "1234",
          role: "OWNER",
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe("SERVER");

      const dbUser = await prisma.user.findUnique({
        where: { username: "rogue_owner_reg_test" },
      });
      expect(dbUser).not.toBeNull();
      expect(dbUser!.role).toBe("SERVER");

      await prisma.user.delete({ where: { username: "rogue_owner_reg_test" } }).catch(() => {});
    });

    test("register with a completely invalid role in body is ignored — user is created as SERVER", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Bad Role",
          username: "bad_role_owner_reg_test",
          password: "1234",
          role: "GOD",
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe("SERVER");

      await prisma.user.delete({ where: { username: "bad_role_owner_reg_test" } }).catch(() => {});
    });

    test("register with role=SERVER succeeds (public registration is still allowed for servers)", async () => {
      const res = await request(app)
        .post("/user/register")
        .set("restaurantid", String(restaurantId))
        .send({
          name: "Valid Server",
          username: "valid_server_reg_test",
          password: "1234",
          role: "SERVER",
        });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe("SERVER");
      const decoded = jwt.verify(res.body.token, JWT_SECRET) as any;
      expect(decoded.role).toBe("SERVER");
    });
  });

  // ─── JWT algorithm pinning ───

  describe("JWT algorithm pinning", () => {
    test("token with 'none' algorithm is rejected by the auth middleware", async () => {
      const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url");
      const payload = Buffer.from(
        JSON.stringify({
          id: 1,
          username: "alice_auth_test",
          role: "SERVER",
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + 3600,
        })
      ).toString("base64url");
      const noneToken = `${header}.${payload}.`;

      const res = await request(app)
        .get(`/user/1`)
        .set("Authorization", noneToken);

      expect(res.status).toBe(403);
      expect(res.body.code).toBe("Forbidden");
    });
  });
});