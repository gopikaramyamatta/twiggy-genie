# Twiggy Genie — Architecture

## Status
Built: web interface, plus `server/` (signup/login, commerce logic, MCP server at `/mcp`, guardrails in `server/core.ts`, JSON file storage). Planned: web-to-server connection, Genie agent, evals, a real database. The web cart is still separate from the server cart.

## Current design
- **Stack:** React 19, TanStack Start/Router, Vite, Tailwind CSS plus `src/styles.css`.
- **Data:** `src/data/restaurants.json` (120) and `src/data/dishes.json` (3,000) are bundled with the app. `src/data/menu.ts` joins them into one dish list.
- **Screen:** `src/routes/index.tsx` handles city, cuisine and text filters, groups size variants into one card per base dish, and holds the cart and favorites in memory (lost on refresh).
- **Cards:** `src/components/dish-card.tsx` picks a variant and restaurant. Closed restaurants cannot be added.
- **Photos:** `src/components/dish-photo.tsx` tries `public/photos/<dish>.jpg`, then Wikimedia Commons, then Wikipedia, then shows an emoji.

```mermaid
flowchart LR
  JSON[Dataset JSON] --> Menu[menu.ts] --> Page[Browse page] --> Cart[In-memory cart]
  Page --> Photos[Local photos / Wikimedia]
```

## Known limits
The web UI has no login or ordering yet. Server guardrails apply to MCP calls only.

## Planned design
```mermaid
flowchart LR
  Web[Web app + Genie chat] --> Agent[Genie agent] --> MCP[MCP server /mcp]
  Client[Claude Desktop / Inspector] --> MCP
  MCP --> API[Commerce API] --> DB[(Postgres)]
  Sim[Order simulator] --> DB
```

- **Auth:** per-user bearer tokens; `POST /api/eval/token` for test users.
- **Order safety:** `preview_order` issues an expiring confirmation id; `place_order` rejects calls without a valid one.
- **Guardrails in code:** allergen and diet checks on cart writes, a second confirmation above ₹2,000, restaurant text treated only as data.
- **Lifecycle:** PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED.
- **Evals:** run at least 25 sample intents and report success, violations, tool calls, latency and cost.
