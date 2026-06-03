import express, { Request, Response } from "express";
import { errorHandler } from "./middlewares/errorHandler";

export const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.static("public"))

app.use((req, res, next) => {
  if (req.is('multipart/form-data')) {
    return next();
  }
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Now register all routes
import payment_router from './routes/payment'
app.use("/payment", payment_router)

import restaurant_router from './routes/restaurant'
app.use('/restaurant', restaurant_router)

import inventory_router from "./routes/inventory"
app.use("/inventory", inventory_router)

import item_router from "./routes/item"
app.use("/item", item_router)

import layout_router from "./routes/layout"
app.use("/layout", layout_router)

import order_router from './routes/order'
app.use('/order', order_router)

import user_router from "./routes/user"
app.use("/user", user_router)

import analytics_router from "./routes/analytics"
app.use("/analytics", analytics_router)

app.use(errorHandler)

app.get("/", (req: Request, res: Response) => {
  console.log('test')
  res.send(`Hello from TypeScript + bros!`);
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(3000, '0.0.0.0', () => {
    console.log('Server running on port 3000');
  });
}
