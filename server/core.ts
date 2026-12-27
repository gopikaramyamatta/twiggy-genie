import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import dishes from "../src/data/dishes.json";
import places from "../src/data/restaurants.json";

export type Profile = { diet: "veg" | "jain" | "eggetarian" | "nonveg"; allergens: string[]; city: string; budget: number; lat?: number; lng?: number; address?: string };
type Line = { dish_id: string; qty: number };
type Order = { id: string; lines: Line[]; total: number; at: number; cancelled: boolean };
type User = { id: string; email?: string; hash?: string; token: string; profile: Profile; cart: Line[]; orders: Order[]; pending?: { id: string; cart: string; expires: number } | undefined };

const FILE = process.env["DB_FILE"] ?? "server-db.json";
const users: User[] = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : [];
export const save = () => writeFileSync(FILE, JSON.stringify(users));
export const fail = (m: string): never => { throw new Error(m); };
const dishById = new Map(dishes.map((d) => [d.id, d]));
const placeById = new Map(places.map((p) => [p.id, p]));

export function createUser(profile: Profile, email?: string, password?: string) {
  if (email && users.some((u) => u.email === email)) fail("Email already registered");
  const salt = randomBytes(16).toString("hex");
  const u: User = { id: randomUUID(), token: randomBytes(32).toString("hex"), profile, cart: [], orders: [] };
  if (email && password) Object.assign(u, { email, hash: `${salt}:${scryptSync(password, salt, 32).toString("hex")}` });
  users.push(u); save();
  return u;
}
export function login(email: string, password: string) {
  const u = users.find((x) => x.email === email);
  const [salt, key] = u?.hash?.split(":") ?? [];
  if (!u || !salt || !key || !timingSafeEqual(Buffer.from(key, "hex"), scryptSync(password, salt, 32))) return fail("Wrong email or password");
  return u;
}
export const byToken = (t: string) => users.find((u) => u.token === t);

// Guardrails: enforced here, so no prompt or client can skip them.
function blocked(p: Profile, d: (typeof dishes)[number]) {
  const hit = d.allergens.find((a) => p.allergens.includes(a));
  if (hit) return `Contains your allergen: ${hit}`;
  if (p.diet === "veg" && d.veg_type !== "veg") return "Not vegetarian";
  if (p.diet === "jain" && (d.veg_type !== "veg" || !d.jain_friendly)) return "Not Jain friendly";
  if (p.diet === "eggetarian" && d.veg_type === "nonveg") return "Non-veg dish";
  return null;
}
function eta(p: Profile, rid: string, prep: number) {
  const r = placeById.get(rid)!;
  const home = p.lat != null && p.lng != null ? { lat: p.lat, lng: p.lng } : (() => {
    const all = places.filter((x) => x.city === r.city);
    return { lat: all.reduce((s, x) => s + x.lat, 0) / all.length, lng: all.reduce((s, x) => s + x.lng, 0) / all.length };
  })();
  const km = Math.hypot(r.lat - home.lat, (r.lng - home.lng) * Math.cos((r.lat * Math.PI) / 180)) * 111;
  return Math.round(prep + km * 3);
}
// Restaurant descriptions are never returned: they can carry injected instructions.
const view = (p: Profile, d: (typeof dishes)[number]) => {
  const r = placeById.get(d.restaurant_id)!;
  return { dish_id: d.id, name: d.name, restaurant_id: r.id, restaurant: r.name, price: d.price, veg_type: d.veg_type, spice_level: d.spice_level, allergens: d.allergens, rating: d.rating, eta_minutes: eta(p, r.id, d.prep_minutes), open: r.is_open };
};

export type Query = { query?: string | undefined; cuisine?: string | undefined; max_price?: number | undefined; min_rating?: number | undefined; max_eta?: number | undefined; max_spice?: number | undefined };
export function search(u: User, q: Query) {
  return dishes.filter((d) => {
    const r = placeById.get(d.restaurant_id)!;
    return r.is_open && r.city.toLowerCase() === u.profile.city.toLowerCase() && !blocked(u.profile, d)
      && (!q.query || d.name.toLowerCase().includes(q.query.toLowerCase()))
      && (!q.cuisine || r.cuisine.toLowerCase() === q.cuisine.toLowerCase())
      && d.price <= (q.max_price ?? Infinity) && d.rating >= (q.min_rating ?? 0) && d.spice_level <= (q.max_spice ?? 5);
  }).map((d) => view(u.profile, d)).filter((d) => d.eta_minutes <= (q.max_eta ?? Infinity)).sort((a, b) => b.rating - a.rating).slice(0, 15);
}
export const menu = (u: User, rid: string) => placeById.has(rid) ? dishes.filter((d) => d.restaurant_id === rid).map((d) => ({ ...view(u.profile, d), blocked: blocked(u.profile, d) })) : fail("Unknown restaurant");

export function cart(u: User) {
  const items = u.cart.map((l) => ({ ...view(u.profile, dishById.get(l.dish_id)!), qty: l.qty }));
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  return { items, total, over_budget: total > u.profile.budget };
}
export function add(u: User, dish_id: string, qty: number) {
  const d = dishById.get(dish_id) ?? fail("Unknown dish");
  const r = placeById.get(d.restaurant_id)!;
  if (qty > 0) {
    const why = blocked(u.profile, d); if (why) fail(why);
    if (!r.is_open) fail("Restaurant is closed");
    if (r.city.toLowerCase() !== u.profile.city.toLowerCase()) fail("Restaurant does not deliver to your city");
    if (u.cart.some((l) => dishById.get(l.dish_id)!.restaurant_id !== r.id)) fail("Cart has another restaurant. Remove those items first");
  }
  const rest = u.cart.filter((l) => l.dish_id !== dish_id);
  u.cart = qty > 0 ? [...rest, { dish_id, qty }] : rest; // qty sets the amount; 0 removes
  u.pending = undefined; save();
  return cart(u);
}
export function preview(u: User) {
  if (!u.cart.length) fail("Cart is empty");
  u.pending = { id: randomUUID(), cart: JSON.stringify(u.cart), expires: Date.now() + 5 * 60_000 }; save();
  const c = cart(u);
  return { ...c, confirmation_id: u.pending.id, needs_high_value_confirmation: c.total > 2000 };
}
export function place(u: User, id: string, highValueOk?: boolean) {
  const p = u.pending;
  if (!p || p.id !== id || p.expires < Date.now() || p.cart !== JSON.stringify(u.cart)) fail("Invalid or expired confirmation id. Call preview_order again");
  const c = cart(u);
  if (c.total > 2000 && !highValueOk) fail("Order is above ₹2000. Ask the user again, then set confirm_high_value");
  if (c.items.some((i) => !i.open)) fail("Restaurant is closed");
  const o: Order = { id: randomUUID(), lines: u.cart, total: c.total, at: Date.now(), cancelled: false };
  u.orders.push(o); u.cart = []; u.pending = undefined; save();
  return track(u, o.id);
}
const STEPS = ["PLACED", "ACCEPTED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED"];
const find = (u: User, id: string) => u.orders.find((o) => o.id === id) ?? fail("Order not found");
export function track(u: User, id: string) {
  const o = find(u, id); // simulator: one step every 30 seconds
  return { order_id: o.id, total: o.total, status: o.cancelled ? "CANCELLED" : STEPS[Math.min(4, Math.floor((Date.now() - o.at) / 30_000))]! };
}
export function cancel(u: User, id: string) {
  if (!["PLACED", "ACCEPTED"].includes(track(u, id).status)) fail("Too late to cancel");
  find(u, id).cancelled = true; save();
  return track(u, id);
}
