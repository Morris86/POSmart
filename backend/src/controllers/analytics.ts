import { Request, Response } from "express";
import { AnalyticsService } from "../services/AnalyticsService";

const analyticsService = new AnalyticsService();

export const get_popular_option_combinations = async (req: Request, res: Response) => {
  try {
    const restaurantId = Number(req.headers["restaurantid"]);
    if (!restaurantId) {
      return res.status(400).json({
        code: "MissingRestaurantId",
        message: "restaurantid header is required",
      });
    }

    const orderItems = await analyticsService.getPopularOptionCombinations(restaurantId);

    // Group by menuItemId + sorted option combo key
    const grouped: Record<number, {
      menuItemName: string;
      combos: Record<string, { options: string[]; count: number }>;
      totalOrdered: number;
    }> = {};

    for (const oi of orderItems) {
      if (!grouped[oi.menuItemId]) {
        grouped[oi.menuItemId] = {
          menuItemName: oi.menuItem.name,
          combos: {},
          totalOrdered: 0,
        };
      }
      const entry = grouped[oi.menuItemId];
      entry.totalOrdered += oi.quantity;

      const optionNames = oi.options.map((o: { name: string }) => o.name);
      const key = optionNames.length > 0 ? optionNames.join(" + ") : "(no options)";

      if (!entry.combos[key]) {
        entry.combos[key] = { options: optionNames, count: 0 };
      }
      entry.combos[key].count += oi.quantity;
    }

    const result = Object.entries(grouped).map(([menuItemId, entry]) => ({
      menuItemId: Number(menuItemId),
      menuItemName: entry.menuItemName,
      totalOrdered: entry.totalOrdered,
      combinations: Object.values(entry.combos)
        .sort((a, b) => b.count - a.count),
    }));

    // Sort by total orders descending
    result.sort((a, b) => b.totalOrdered - a.totalOrdered);

    return res.status(200).json(result);
  } catch (err: unknown) {
    return res.status(500).json({
      code: "UnexpectedServerError",
      message: "Unexpected server error",
    });
  }
};

export const get_items_by_popularity = async (req: Request, res: Response) => {
  try {
    const restaurantId = Number(req.headers["restaurantid"]);
    if (!restaurantId) {
      return res.status(400).json({
        code: "MissingRestaurantId",
        message: "restaurantid header is required",
      });
    }

    const items = await analyticsService.getMenuItemsByPopularity(restaurantId);

    const result = items.map((item: typeof items[number]) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      price: item.price,
      imageUrl: item.imageUrl,
      isActive: item.isActive,
      categoryId: item.categoryId,
      category: item.category,
      timesOrdered: item.orderItems.reduce((sum: number, oi: { quantity: number }) => sum + oi.quantity, 0),
    }));

    return res.status(200).json(result);
  } catch (err: unknown) {
    return res.status(500).json({
      code: "UnexpectedServerError",
      message: "Unexpected server error",
    });
  }
};
