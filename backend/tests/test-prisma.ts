import { prisma } from "../prisma/prisma.config";
import { Restaurant, User, Table, MenuCategory, MenuItem, MenuItemOptionGroup, MenuItemOption, Order, OrderItem, OrderItemOption } from "../generated/prisma/client";

async function main() {
  await prisma.$connect();
  console.log("Connected!\n");

  const restaurants: Restaurant[] = await prisma.restaurant.findMany();
  console.log("Restaurants:", restaurants, "\n");

  const users: User[] = await prisma.user.findMany();
  console.log("Users:", users, "\n");

  const tables: Table[] = await prisma.table.findMany();
  console.log("Tables:", tables, "\n");

  // const categories: MenuCategory[] = await prisma.menuCategory.findMany();
  // console.log("Menu Categories:", categories, "\n");

  // const menuItems: MenuItem[] = await prisma.menuItem.findMany();
  // console.log("Menu Items:", menuItems, "\n");

  // const optionGroups: MenuItemOptionGroup[] = await prisma.menuItemOptionGroup.findMany();
  // console.log("Menu Item Option Groups:", optionGroups, "\n");

  // const options: MenuItemOption[] = await prisma.menuItemOption.findMany();
  // console.log("Menu Item Options:", options, "\n");

  const orders: Order[] = await prisma.order.findMany();
  console.log("Orders:", orders, "\n");

  // const orderItems: OrderItem[] = await prisma.orderItem.findMany();
  // console.log("Order Items:", orderItems, "\n");

  // const orderItemOptions: OrderItemOption[] = await prisma.orderItemOption.findMany();
  // console.log("Order Item Options:", orderItemOptions, "\n");

  await prisma.$disconnect();
  console.log("Disconnected.");
}

main().catch((err) => console.error(err));
