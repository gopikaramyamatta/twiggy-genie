# Twiggy Genie

Food-browsing web app (120 restaurants, 3,000 dishes) plus a commerce backend with an MCP server.

## Run the web app

Requires [Bun](https://bun.sh/) and a recent Node.js.

```sh
bun install --frozen-lockfile
bun run dev
```

## Check the project

```sh
bun run test
bun run lint
bun run build
```

## Not connected yet

The web app is not connected to the backend, so its cart is a preview only. The Genie chat agent and evals are not built.

## Backend and MCP server

Start: `bun server/index.ts` (port 3001). Check: `bun server/smoke.ts`.

Test token: `curl -X POST localhost:3001/api/eval/token -d '{"diet":"veg","allergens":[],"city":"Hyderabad","budget":500}'`

MCP endpoint: `http://localhost:3001/mcp` with header `Authorization: Bearer <token>`.
