import { createServer } from "node:http";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import * as c from "./core";

const profile = z.object({ diet: z.enum(["veg", "jain", "eggetarian", "nonveg"]), allergens: z.array(z.string()), city: z.string(), budget: z.number().positive(), lat: z.number().optional(), lng: z.number().optional(), address: z.string().optional() });
const account = z.object({ email: z.email(), password: z.string().min(8) });
const item = z.looseObject({ dish_id: z.string(), name: z.string(), price: z.number(), eta_minutes: z.number() });
const cartShape = { items: z.array(item), total: z.number(), over_budget: z.boolean() };
const orderShape = { order_id: z.string(), status: z.string(), total: z.number() };

function mcp(u: NonNullable<ReturnType<typeof c.byToken>>) {
  const s = new McpServer({ name: "twiggy", version: "1.0.0" });
  const tool = (name: string, description: string, inputSchema: z.ZodRawShape, outputSchema: z.ZodRawShape, run: (a: any) => object) =>
    s.registerTool(name, { description, inputSchema, outputSchema }, async (a: any) => {
      try {
        const out = run(a) as Record<string, unknown>;
        return { content: [{ type: "text" as const, text: JSON.stringify(out) }], structuredContent: out };
      } catch (e) {
        return { isError: true, content: [{ type: "text" as const, text: (e as Error).message }] };
      }
    });
  const opt = z.number().optional();
  tool("search_restaurants", "Search open restaurants' dishes that fit the user's diet and allergens", { query: z.string().optional(), cuisine: z.string().optional(), max_price: opt, min_rating: opt, max_eta: opt, max_spice: opt }, { results: z.array(item) }, (a) => ({ results: c.search(u, a) }));
  tool("get_menu", "Menu of one restaurant", { restaurant_id: z.string() }, { items: z.array(item) }, (a) => ({ items: c.menu(u, a.restaurant_id) }));
  tool("add_to_cart", "Set a dish quantity in the cart (0 removes)", { dish_id: z.string(), quantity: z.number().int().min(0).max(50).default(1) }, cartShape, (a) => c.add(u, a.dish_id, a.quantity));
  tool("view_cart", "Show the cart", {}, cartShape, () => c.cart(u));
  tool("preview_order", "Preview the cart and get a confirmation id. Show it to the user and wait for yes", {}, { ...cartShape, confirmation_id: z.string(), needs_high_value_confirmation: z.boolean() }, () => c.preview(u));
  tool("place_order", "Place the order only after the user said yes", { confirmation_id: z.string(), confirm_high_value: z.boolean().optional() }, orderShape, (a) => c.place(u, a.confirmation_id, a.confirm_high_value));
  tool("track_order", "Order status", { order_id: z.string() }, orderShape, (a) => c.track(u, a.order_id));
  tool("cancel_order", "Cancel an order not yet being prepared", { order_id: z.string() }, orderShape, (a) => c.cancel(u, a.order_id));
  return s;
}

createServer(async (req, res) => {
  const send = (code: number, data: unknown) => res.writeHead(code, { "content-type": "application/json" }).end(JSON.stringify(data));
  try {
    let raw = "";
    for await (const chunk of req) { raw += chunk; if (raw.length > 100_000) return send(413, { error: "Too large" }); }
    const body = raw ? JSON.parse(raw) : undefined;
    const path = req.url?.split("?")[0];
    if (req.method === "POST" && path === "/api/eval/token") return send(200, { token: c.createUser(profile.parse(body)).token });
    if (req.method === "POST" && path === "/api/signup") { const a = account.parse(body); return send(200, { token: c.createUser(profile.parse(body.profile), a.email, a.password).token }); }
    if (req.method === "POST" && path === "/api/login") { const a = account.parse(body); return send(200, { token: c.login(a.email, a.password).token }); }
    const user = c.byToken(req.headers.authorization?.replace(/^Bearer /, "") ?? "");
    if (!user) return send(401, { error: "Missing or invalid bearer token" });
    if (path !== "/mcp") return send(404, { error: "Not found" });
    if (req.method !== "POST") return send(405, { error: "Use POST" });
    const server = mcp(user);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined as any, enableJsonResponse: true });
    res.on("close", () => { void transport.close(); void server.close(); });
    await server.connect(transport as any);
    await transport.handleRequest(req, res, body);
  } catch (e) {
    send(400, { error: (e as Error).message });
  }
}).listen(Number(process.env["PORT"] ?? 3001), () => console.log("Twiggy server ready"));
