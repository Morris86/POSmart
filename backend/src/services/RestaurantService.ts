import { prisma } from "../../prisma/prisma.config";
import { postRestaurant, Restaurant } from "../models/general";


export class RestaurantService {
  async create(data: postRestaurant) {
    return prisma.restaurant.create({ data });
  }

  async findAll() {
    return prisma.restaurant.findMany();
  }

  async findById(id: number) {
    return prisma.restaurant.findUnique({ where: { id } });
  }

  async findByName(name: string){
    return prisma.restaurant.findMany({ where: {name} })
  }

  async update(id: number, data: any) {
    return prisma.restaurant.update({ where: { id }, data });
  }

  async delete(id: number) {
    return prisma.restaurant.delete({ where: { id } });
  }

  async getUsers(restaurantId: number) {
    return prisma.user.findMany({ where: { restaurantId } });
  }
  async getOptionGroups(restaurantId: number) {
    return prisma.menuItemOptionGroup.findMany({
      where: { restaurantId },
      include: {
        options: true,
        menuItems: true,
      },
    });
  }

  async getOptions(restaurantId: number) {
    return prisma.menuItemOption.findMany({
      where: { restaurantId },
      include: {
        optionGroup: true,
        menuItems: true,
      },
    });
  }
  async getTables(restaurantId: number) {
    return prisma.table.findMany({ where: { restaurantId } });
  }

  async getCategories(restaurantId: number) {
    return prisma.menuCategory.findMany({ where: { restaurantId } });
  }

  async getMenuItems(restaurantId: number) {
    return prisma.menuItem.findMany({ where: { restaurantId } });
  }

async getFullRestaurant(restaurantId: number) {
  return prisma.restaurant.findUnique({
    where: { id: restaurantId },
    include: {
      users: true,
      tables: true,

      categories: {
        include: {
          menuItems: {
            include: {
              optionGroups: {
                include: { options: true },
              },
              options: true,
            },
          },
        },
      },

      optionGroups: {
        include: {
          options: true,
          menuItems: true,
        },
      },

      options: {
        include: {
          optionGroup: true,
          menuItems: true,
        },
      },
    },
  });
}
}