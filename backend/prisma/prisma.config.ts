import { PrismaClient } from "../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg"; 

const adapter = new PrismaPg({
  host: "db",
  port: 5432,
  user: "postgres",
  password: "password", 
  database: "mydatabase",
});

export const prisma = new PrismaClient({
  adapter,
});
