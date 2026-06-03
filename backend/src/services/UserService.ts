import { prisma } from "../../prisma/prisma.config";

export class UserService {
  // Create a new user
  async createUser(data: {
    name: string;
    username: string;
    password: string;
    role: "OWNER" | "SERVER";
    restaurantId: number;
  }) {
    return prisma.user.create({
      data: {
        name: data.name,
        username: data.username,
        password: data.password,
        role: data.role,
        restaurantId: data.restaurantId,
      },
    });
  }

  // Get all users
  async findAll() {
    return prisma.user.findMany({
      include: { orders: true, restaurant: true },
    });
  }

  // Get all users scoped to a specific restaurant
  async findAllByRestaurant(restaurantId: number) {
    return prisma.user.findMany({
      where: { restaurantId },
    });
  }

  // Get a user by ID
  async findById(id: number) {
    return prisma.user.findUnique({
      where: { id },
      include: { orders: true, restaurant: true },
    });
  }

  // Update a user
  async updateUser(id: number, data: {
    name?: string;
    username?: string;
    password?: string;
    role?: "OWNER" | "SERVER";
    restaurantId?: number;
  }) {
    return prisma.user.update({
      where: { id },
      data: {
        name: data.name,
        username: data.username,
        password: data.password,
        role: data.role,
        restaurantId: data.restaurantId,
      },
    });
  }

  // Find a user by username
  async findByUsername(username: string) {
    return prisma.user.findUnique({
      where: { username },
      include: { orders: true, restaurant: true },
    });
  }

  // Delete a user
  async deleteUser(id: number) {
    return prisma.user.delete({
      where: { id },
    });
  }
}