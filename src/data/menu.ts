import rawDishes from "./dishes.json";
import rawRestaurants from "./restaurants.json";

export type DishCategory = string;
export type FoodArt = "biryani" | "vegetarian" | "dosa" | "chettinad" | "salad" | "mutton";
export type Dish = { id: string; name: string; base: string; restaurant: string; city: string; open: boolean; category: DishCategory; price: number; rating: number; prepMinutes: number; spiceLevel: number; vegType: "veg" | "nonveg" | "egg"; allergens: string[]; badge: string; art: FoodArt; emoji: string };

const places = new Map(rawRestaurants.map((r) => [r.id, r]));
const arts: FoodArt[] = ["biryani", "vegetarian", "dosa", "chettinad", "salad", "mutton"];

export const dishes: Dish[] = rawDishes.map((d, i) => {
  const r = places.get(d.restaurant_id)!;
  const base = d.name.replace(/\s*\([^)]*\)/g, "");
  return { id: d.id, name: d.name, base, restaurant: r.name, city: r.city, open: r.is_open, category: r.cuisine, price: d.price, rating: d.rating, prepMinutes: d.prep_minutes, spiceLevel: d.spice_level, vegType: d.veg_type as Dish["vegType"], allergens: d.allergens, badge: r.cuisine, art: arts[i % arts.length]!, emoji: "🍽️" };
});
export const cities = [...new Set(dishes.map((d) => d.city))].sort();
export const cuisines = [...new Set(dishes.map((d) => d.category))].sort();
