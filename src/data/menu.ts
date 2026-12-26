export type DishCategory = "Biryani" | "South Indian" | "Healthy" | "Seafood";
export type FoodArt = "biryani" | "vegetarian" | "dosa" | "chettinad" | "salad" | "mutton";

export type Dish = {
  id: string;
  name: string;
  restaurant: string;
  category: DishCategory;
  price: number;
  rating: number;
  prepMinutes: number;
  spiceLevel: number;
  vegType: "veg" | "nonveg" | "egg";
  allergens: string[];
  badge: string;
  art: FoodArt;
  emoji: string;
};

// Small, preview-ready selections from the menu bundled with the uploaded project.
export const dishes: Dish[] = [
  {
    id: "D0695",
    name: "Hyderabadi Chicken Biryani (Combo)",
    restaurant: "Urban Express 28",
    category: "Biryani",
    price: 272,
    rating: 4.8,
    prepMinutes: 10,
    spiceLevel: 5,
    vegType: "nonveg",
    allergens: [],
    badge: "Genie’s pick",
    art: "biryani",
    emoji: "🍛",
  },
  {
    id: "D0690",
    name: "Veg Dum Biryani (Special)",
    restaurant: "Urban Express 28",
    category: "Biryani",
    price: 272,
    rating: 4.8,
    prepMinutes: 30,
    spiceLevel: 3,
    vegType: "veg",
    allergens: ["tree_nut"],
    badge: "Vegetarian favorite",
    art: "vegetarian",
    emoji: "🍚",
  },
  {
    id: "D0827",
    name: "Mysore Masala Dosa",
    restaurant: "Chaat Darbar 34",
    category: "South Indian",
    price: 184,
    rating: 4.3,
    prepMinutes: 10,
    spiceLevel: 5,
    vegType: "veg",
    allergens: [],
    badge: "Made to share",
    art: "dosa",
    emoji: "🥞",
  },
  {
    id: "D0834",
    name: "Chettinad Chicken (Large)",
    restaurant: "Chaat Darbar 34",
    category: "South Indian",
    price: 231,
    rating: 4.8,
    prepMinutes: 25,
    spiceLevel: 5,
    vegType: "nonveg",
    allergens: [],
    badge: "A little fiery",
    art: "chettinad",
    emoji: "🍗",
  },
  {
    id: "D1130",
    name: "Paneer Tikka Salad",
    restaurant: "Royal Kitchen 46",
    category: "Healthy",
    price: 405,
    rating: 4.8,
    prepMinutes: 15,
    spiceLevel: 3,
    vegType: "veg",
    allergens: ["dairy"],
    badge: "Fresh & lovely",
    art: "salad",
    emoji: "🥗",
  },
  {
    id: "D1297",
    name: "Mutton Biryani (Combo)",
    restaurant: "Urban Junction 52",
    category: "Biryani",
    price: 184,
    rating: 4.8,
    prepMinutes: 10,
    spiceLevel: 4,
    vegType: "nonveg",
    allergens: [],
    badge: "Good things inside",
    art: "mutton",
    emoji: "🍲",
  },
];