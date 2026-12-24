# Twiggy Genie (partial build)
Run `npm install && npm start`, then open http://localhost:3000. The Genie chat is rule-based, not an LLM.
Run `npm install && npm start`, then open http://localhost:3000. The Genie chat is rule-based, not an LLM.
    Dish search, safety rules, cart, orders -> core.js
    MCP client -> /mcp (server.js) -> core.js -> data/*.json
Run (Node 22): `npm install && npm test && npm start` (PORT optional; no other env vars or API keys).

Test token:

    curl -X POST localhost:3000/api/eval/token -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'

MCP Inspector: `npx @modelcontextprotocol/inspector`, choose Streamable HTTP, URL http://localhost:3000/mcp, header `Authorization: Bearer <token>`.

Assumptions: user sits at the city centre; 20 km/h travel; 5% tax; ₹40 delivery per restaurant; status advances every 30 s; hours are IST. `add_to_cart` sets the quantity (0 removes).

Limits: data is in memory and lost on restart. MCP cannot prove a human approved `place_order` or `confirm_high_value`; the client must ask.

Not built: LLM agent and streaming chat, PostgreSQL/Prisma and migrations, profile editing, intent evaluation (no results exist), deployment guide.
