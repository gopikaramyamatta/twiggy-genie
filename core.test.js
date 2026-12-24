import test from 'node:test';import assert from 'node:assert/strict';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import * as c from './core.js';import {app} from './server.js';
const noon=new Date('2026-12-23T07:00:00Z'),P={diet:'veg',allergens:['peanut'],city:'Bengaluru',budget:500};
test('search never breaks diet, allergen or city rules',()=>{for(const diet of['veg','jain','eggetarian']){
  const u=c.createUser({...P,diet}),{results}=c.search(u,{},noon);assert.ok(results.length);
  for(const r of results){const d=c.D.get(r.dish_id);assert.ok(c.suits(u,d));assert.notEqual(d.veg_type,'nonveg');assert.ok(!d.allergens.includes('peanut'))}}});
test('blocks unsafe dishes and bad confirmations',()=>{
  const u=c.createUser(P),bad=[...c.D.values()].find(d=>d.allergens.includes('peanut'));
  assert.throws(()=>c.addToCart(u,{dish_id:bad.id,quantity:1},noon),/Blocked/);
  const dish=c.search(u,{},noon).results[0];c.addToCart(u,{dish_id:dish.dish_id,quantity:20},noon);
  const p=c.preview(u,noon);assert.ok(p.needs_extra_confirmation);
  assert.throws(()=>c.place(u,{confirmation_id:p.confirmation_id},noon),/2000/);
  assert.throws(()=>c.place(u,{confirmation_id:p.confirmation_id,confirm_high_value:true},new Date(+noon+4e5)),/expired/);
  const o=c.place(u,{confirmation_id:p.confirmation_id,confirm_high_value:true},noon);assert.equal(o.status,'PLACED');
  assert.throws(()=>c.track(c.createUser(P),o,noon),/not found/);
  assert.equal(c.track(u,o,new Date(+noon+2e5)).status,'DELIVERED')});
test('MCP over HTTP with eval token',async()=>{
  await new Promise(r=>app.listen(0,r));const base=`http://127.0.0.1:${app.address().port}`;
  const{token}=await(await fetch(base+'/api/eval/token',{method:'POST',body:JSON.stringify(P)})).json();
  assert.equal((await fetch(base+'/mcp',{method:'POST'})).status,401);
  const cl=new Client({name:'t',version:'1'});
  await cl.connect(new StreamableHTTPClientTransport(new URL(base+'/mcp'),{requestInit:{headers:{authorization:'Bearer '+token}}}));
  assert.equal((await cl.listTools()).tools.length,8);
  const r=await cl.callTool({name:'view_cart',arguments:{}});assert.equal(r.structuredContent.total,0);
  await cl.close();app.close()});
test('cart accepts dishes from several restaurants',()=>{
  const u=c.createUser(P),{results}=c.search(u,{},noon),seen=new Map(results.map(r=>[r.restaurant_id,r]));
  const two=[...seen.values()].slice(0,2);assert.equal(two.length,2);
  for(const d of two)c.addToCart(u,{dish_id:d.dish_id,quantity:1},noon);
  const cart=c.viewCart(u);assert.equal(cart.items.length,2);assert.equal(cart.delivery_fee,80);
  assert.equal(c.place(u,{confirmation_id:c.preview(u,noon).confirmation_id},noon).status,'PLACED')});
