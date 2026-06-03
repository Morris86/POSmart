import { prisma } from "../prisma/prisma.config";
import bcrypt from 'bcrypt'
import {
  MenuCategory,
  MenuItem,
  MenuItemOption,
  MenuItemOptionGroup,
  Restaurant,
  Table,
  Floor,
  User,
  Role,
} from "../generated/prisma/client";

async function main() {
  console.log("Seeding database...");

  // ------------------------
  // Clear existing data
  // ------------------------
  await prisma.orderItemOption.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.menuItemOption.deleteMany();
  await prisma.menuItemOptionGroup.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.menuCategory.deleteMany();
  await prisma.table.deleteMany();
  await prisma.floor.deleteMany();
  await prisma.user.deleteMany();
  await prisma.restaurant.deleteMany();

  // ------------------------
  // Restaurants
  // ------------------------
  const restaurantsData = [
    { name: "Urban Grill", address: "123 Main St" },
    { name: "Pizza Palace", address: "456 Oak Ave" },
  ];

  const restaurants: Restaurant[] = [];
  for (const data of restaurantsData) {
    const r = await prisma.restaurant.create({ data });
    restaurants.push(r);
  }

  // ------------------------
  // Users
  // ------------------------
  const usersData = [
    { name: "Isaac Hall", username: "test", password: await bcrypt.hash("1234", 10), role: Role.OWNER, restaurantId: restaurants[0].id },
    { name: "Josh Gundersen", username: "test1", password: await bcrypt.hash("1234", 10), role: Role.SERVER, restaurantId: restaurants[0].id },
    { name: "Morris", username: "test2", password: await bcrypt.hash("1234", 10), role: Role.OWNER, restaurantId: restaurants[1].id },
    { name: "Henry", username: "test3", password: await bcrypt.hash("1234", 10), role: Role.SERVER, restaurantId: restaurants[1].id },
  ];

  const users: User[] = [];
  for (const data of usersData) {
    const u = await prisma.user.create({ data });
    users.push(u);
  }

  // ------------------------
  // Floors
  // ------------------------
  const floors: Floor[] = [];
  for (const r of restaurants) {
    const floor = await prisma.floor.create({
      data: {
        label: "Main Floor",
        restaurantId: r.id,
      },
    });
    floors.push(floor);
  }

  // ------------------------
  // Tables
  // ------------------------
  const tables: Table[] = [];
  for (let i = 0; i < restaurants.length; i++) {
    const r = restaurants[i];
    const floor = floors[i];
    for (let j = 1; j <= 5; j++) {
      const t = await prisma.table.create({
        data: {
          number: j,
          x: j * 1.5,
          y: j * 2.0,
          w: 100,
          h: 100,
          restaurantId: r.id,
          floorId: floor.id,
        },
      });
      tables.push(t);
    }
  }

  // ------------------------
  // Categories
  // ------------------------
  const categoriesData = [
    { name: "Burgers", restaurantId: restaurants[0].id },
    { name: "Sides", restaurantId: restaurants[0].id },
    { name: "Drinks", restaurantId: restaurants[0].id },
    { name: "Pizzas", restaurantId: restaurants[1].id },
    { name: "Pastas", restaurantId: restaurants[1].id },
    { name: "Desserts", restaurantId: restaurants[1].id },
  ];

  const categories: MenuCategory[] = [];
  for (const data of categoriesData) {
    const c = await prisma.menuCategory.create({ data });
    categories.push(c);
  }

  // ------------------------
  // Menu Items
  // ------------------------
  const menuItemsData = [
    // Urban Grill
    { name: "Classic Cheeseburger", description: "Beef patty with cheese, lettuce, tomato, and pickles", price: 8.99, categoryId: categories[0].id, restaurantId: restaurants[0].id, imageUrl: "https://images.pexels.com/photos/1639562/pexels-photo-1639562.jpeg" },
    { name: "Bacon Burger", description: "Beef patty with crispy bacon and cheddar cheese", price: 9.99, categoryId: categories[0].id, restaurantId: restaurants[0].id, imageUrl: "https://images.pexels.com/photos/1639562/pexels-photo-1639562.jpeg" },
    { name: "Veggie Burger", description: "Plant-based patty with lettuce, tomato, and avocado", price: 8.49, categoryId: categories[0].id, restaurantId: restaurants[0].id, imageUrl: "https://images.pexels.com/photos/1639562/pexels-photo-1639562.jpeg" },
    { name: "French Fries", description: "Crispy golden fries", price: 3.50, categoryId: categories[1].id, restaurantId: restaurants[0].id, imageUrl: "https://images.pexels.com/photos/1583884/pexels-photo-1583884.jpeg" },
    { name: "Salad", description: "Healthy option", price: 3.50, categoryId: categories[1].id, restaurantId: restaurants[0].id, imageUrl: "https://images.pexels.com/photos/1059905/pexels-photo-1059905.jpeg" },
    { name: "Chips", description: "Tasty!", price: 3.50, categoryId: categories[1].id, restaurantId: restaurants[0].id, imageUrl: "https://images.pexels.com/photos/568805/pexels-photo-568805.jpeg" },
    { name: "Onion Rings", description: "Battered and fried onion rings", price: 4.00, categoryId: categories[1].id, restaurantId: restaurants[0].id, imageUrl: "https://images.pexels.com/photos/263049/pexels-photo-263049.jpeg" },
    { name: "Cola", description: "Chilled soda", price: 2.00, categoryId: categories[2].id, restaurantId: restaurants[0].id, imageUrl: "https://images.pexels.com/photos/2983100/pexels-photo-2983100.jpeg" },
    { name: "Lemonade", description: "Freshly squeezed lemonade", price: 2.50, categoryId: categories[2].id, restaurantId: restaurants[0].id, imageUrl: "https://images.pexels.com/photos/2109099/pexels-photo-2109099.jpeg" },

    // Pizza Palace
    { name: "Margherita Pizza", description: "Tomato, mozzarella, and basil", price: 11.99, categoryId: categories[3].id, restaurantId: restaurants[1].id },
    { name: "Pepperoni Pizza", description: "Classic pepperoni and mozzarella", price: 12.99, categoryId: categories[3].id, restaurantId: restaurants[1].id },
    { name: "Spaghetti Carbonara", description: "Spaghetti with creamy bacon sauce", price: 13.50, categoryId: categories[4].id, restaurantId: restaurants[1].id },
    { name: "Tiramisu", description: "Classic Italian dessert with coffee and mascarpone", price: 6.50, categoryId: categories[5].id, restaurantId: restaurants[1].id },
  ];

  const menuItems: MenuItem[] = [];
  for (const data of menuItemsData) {
    const m = await prisma.menuItem.create({ data });
    menuItems.push(m);
  }

  // ------------------------
  // Option Groups & Options
  // ------------------------
  const sidesGroup = await prisma.menuItemOptionGroup.create({
    data: {
      name: "Choose a side",
      required: true,
      multiple: false,
      restaurant: { connect: { id: restaurants[0].id } },
      menuItems: { connect: menuItems.filter(mi => mi.categoryId === categories[0].id).map(mi => ({ id: mi.id })) },
      containedItems: { connect: menuItems.filter(mi => mi.categoryId === categories[1].id).map(mi => ({ id: mi.id })) },
    },
  });

  const sizeGroup = await prisma.menuItemOptionGroup.create({
    data: {
      name: "Size",
      required: true,
      multiple: false,
      restaurant: { connect: { id: restaurants[0].id } },
      menuItems: { connect: menuItems.filter(mi => mi.categoryId === categories[1].id || mi.categoryId === categories[2].id).map(mi => ({ id: mi.id })) },
    },
  });

  const sizeOptions = [
    { name: "Small", priceDelta: 0 },
    { name: "Medium", priceDelta: 1 },
    { name: "Large", priceDelta: 2 },
  ];

  for (const option of sizeOptions) {
    await prisma.menuItemOption.create({
      data: {
        name: option.name,
        priceDelta: option.priceDelta,
        restaurant: { connect: { id: restaurants[0].id } },
        optionGroup: { connect: { id: sizeGroup.id } },
      },
    });
  }

  const toppings = await prisma.menuItemOptionGroup.create({
    data: {
      name: "Toppings",
      required: false,
      multiple: true,
      restaurant: { connect: { id: restaurants[0].id } },
      menuItems: { connect: menuItems.filter(mi => mi.categoryId === categories[0].id).map(mi => ({ id: mi.id })) },
    },
  });

  const burgerExtras = [
    { name: "Extra Cheese", priceDelta: 1.50 },
    { name: "Bacon", priceDelta: 2.00 },
    { name: "Avocado", priceDelta: 2.50 },
  ];

  for (const extra of burgerExtras) {
    await prisma.menuItemOption.create({
      data: {
        name: extra.name,
        priceDelta: extra.priceDelta,
        restaurant: { connect: { id: restaurants[0].id } },
        optionGroup: { connect: { id: toppings.id } },
        menuItems: { connect: menuItems.filter(mi => mi.categoryId === categories[0].id).map(mi => ({ id: mi.id })) },
      },
    });
  }

  console.log("Seeding finished with realistic data!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });