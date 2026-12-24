import fs from 'node:fs';
import {randomUUID as id, randomBytes, scryptSync, timingSafeEqual} from 'node:crypto';
const load=f=>JSON.parse(fs.readFileSync(new URL(`./data/${f}.json`,import.meta.url)));
export const R=new Map(load('restaurants').map(r=>[r.id,r])), D=new Map(load('dishes').map(d=>[d.id,d]));
const users=new Map(), tokens=new Map(), TTL=864e5;
export const fail=m=>{throw new Error(m)};
const ALL=['dairy','egg','gluten','peanut','shellfish','soy','tree_nut'];
export function createUser({diet,allergens=[],city,budget=500,address=''}={}){
  if(!['veg','nonveg','jain','eggetarian'].includes(diet))fail('Invalid diet');
  if(!Array.isArray(allergens))fail('allergens must be an array');
  const a=allergens.map(x=>{const n=String(x).toLowerCase().trim().replace(/[ -]/g,'_').replace(/s$/,'');return ALL.includes(n)?n:fail(`Unknown allergen: ${x}`)});
  const pts=[...R.values()].filter(r=>r.city===city); if(!pts.length)fail('Unsupported city');
  if(!(budget>0))fail('Invalid budget');
  const avg=k=>pts.reduce((s,r)=>s+r[k],0)/pts.length; // assumed location: city centre
  const u={id:id(),diet,allergens:a,city,budget,address,lat:avg('lat'),lng:avg('lng'),cart:{},previews:new Map(),orders:new Map()};
  users.set(u.id,u); return u;
}
export function setCity(u,city){const pts=[...R.values()].filter(r=>r.city===city);if(!pts.length)fail('Unsupported city');
  if(city!==u.city){u.city=city;u.cart={};u.previews.clear();for(const k of['lat','lng'])u[k]=pts.reduce((s,r)=>s+r[k],0)/pts.length}}
export function setPrefs(u,{diet,allergens,address}){const t=createUser({diet,allergens,city:u.city});users.delete(t.id);
  Object.assign(u,{diet:t.diet,allergens:t.allergens,address:String(address??'').slice(0,200),cart:{}});u.previews.clear()}
export function issue(u){const t=randomBytes(32).toString('hex');tokens.set(t,{u,exp:Date.now()+TTL});return t}
export function auth(t){const s=tokens.get(t);return s&&s.exp>Date.now()?s.u:null}
export const logout=t=>tokens.delete(t);
const accounts=new Map(), hash=(p,s)=>scryptSync(p,s,32);
export function signup({email,password,...profile}){
  if(!email||!(password?.length>=6))fail('Could not sign up. Please check your email and password.');
  if(accounts.has(email))fail('Account exists');
  const u=createUser(profile),salt=randomBytes(16);accounts.set(email,{u,salt,h:hash(password,salt)});return issue(u);
}
export function login({email,password}){const a=accounts.get(email);
  if(!a)return signup({email,password,diet:'nonveg',city:'Hyderabad'}); // first login creates the account
  if(!a||!timingSafeEqual(a.h,hash(String(password),a.salt)))fail('Invalid credentials');return issue(a.u)}

export const suits=(u,d)=>({veg:d.veg_type==='veg',jain:d.veg_type==='veg'&&d.jain_friendly,eggetarian:d.veg_type!=='nonveg',nonveg:true}[u.diet])&&!d.allergens.some(a=>u.allergens.includes(a));
export function isOpen(r,now=new Date()){
  const m=(now.getUTCHours()*60+now.getUTCMinutes()+330)%1440; // IST
  const [a,b]=r.open_hours.split('-').map(x=>{const [h,n]=x.split(':');return h*60+ +n});
  return r.is_open&&(process.argv.includes('--demo')||(a<b?m>=a&&m<b:m>=a||m<b));
}
export function eta(u,r,prep){const k=Math.PI/180,h=Math.sin((r.lat-u.lat)*k/2)**2+Math.cos(u.lat*k)*Math.cos(r.lat*k)*Math.sin((r.lng-u.lng)*k/2)**2;
  return Math.ceil(prep+12742*Math.asin(Math.sqrt(h))*3)} // 20 km/h
const restaurant=rid=>R.get(rid)??fail('Restaurant not found');
// description is deliberately never returned: it is untrusted text
const view=(u,d,r=R.get(d.restaurant_id),now)=>({dish_id:d.id,name:d.name,restaurant_id:r.id,restaurant:r.name,cuisine:r.cuisine,open:isOpen(r,now),hours:r.open_hours,price:d.price,spice_level:d.spice_level,rating:d.rating,veg_type:d.veg_type,allergens:d.allergens,eta_minutes:eta(u,r,d.prep_minutes)});

export function search(u,{query,cuisine,max_price,min_rating=0,max_eta,min_spice,max_spice,include_closed},now){
  const out=[];
  for(const d of D.values()){const r=R.get(d.restaurant_id);
    if(r.city!==u.city||(!include_closed&&!isOpen(r,now))||!suits(u,d)||r.rating<min_rating)continue;
    if(query&&!d.name.toLowerCase().includes(query.toLowerCase()))continue;
    if(cuisine&&r.cuisine.toLowerCase()!==cuisine.toLowerCase())continue;
    if(d.price>(max_price??Infinity)||d.spice_level<(min_spice??1)||d.spice_level>(max_spice??5))continue;
    const v=view(u,d,r,now); if(v.eta_minutes<=(max_eta??Infinity))out.push(v);}
  return {results:out.sort((a,b)=>b.open-a.open||b.rating-a.rating||a.price-b.price).slice(0,20)};
}
export function menu(u,{restaurant_id}){const r=restaurant(restaurant_id);
  return {open:isOpen(r),dishes:[...D.values()].filter(d=>d.restaurant_id===r.id&&suits(u,d)).map(d=>view(u,d,r))}}
function check(u,did,now){const d=D.get(did)??fail('Dish not found'),r=R.get(d.restaurant_id);
  if(!suits(u,d))fail('Blocked: conflicts with your diet or allergens');
  if(r.city!==u.city)fail('Restaurant does not serve your city');
  if(!isOpen(r,now))fail('Restaurant is closed');return d}
export function viewCart(u){
  const items=Object.entries(u.cart).map(([k,q])=>{const d=D.get(k);return{dish_id:k,name:d.name,quantity:q,price:d.price,line_total:d.price*q}});
  const subtotal=items.reduce((s,i)=>s+i.line_total,0),tax=Math.round(subtotal*.05),delivery_fee=40*new Set(items.map(i=>D.get(i.dish_id).restaurant_id)).size;
  return {items,subtotal,tax,delivery_fee,total:subtotal+tax+delivery_fee};
}
export function addToCart(u,{dish_id,quantity},now){ // sets quantity; 0 removes
  if(!Number.isInteger(quantity)||quantity<0||quantity>50)fail('Quantity must be 0-50');
  if(quantity){const d=check(u,dish_id,now);
    u.cart[dish_id]=quantity;}else delete u.cart[dish_id];
  u.previews.clear(); return viewCart(u);
}
export function preview(u,now){
  const c=viewCart(u);if(!c.items.length)fail('Cart is empty');
  c.items.forEach(i=>check(u,i.dish_id,now));
  const confirmation_id=id();u.previews.set(confirmation_id,{exp:+(now??new Date())+3e5,cart:JSON.stringify(u.cart)});
  return {...c,confirmation_id,address:u.address,over_budget:c.total>u.budget,needs_extra_confirmation:c.total>2000};
}
export function place(u,{confirmation_id,confirm_high_value},now){
  const p=u.previews.get(confirmation_id);
  if(!p||p.exp<+(now??new Date())||p.cart!==JSON.stringify(u.cart))fail('Invalid or expired confirmation; preview again');
  const c=viewCart(u);c.items.forEach(i=>check(u,i.dish_id,now));
  if(c.total>2000&&confirm_high_value!==true)fail('Total exceeds ₹2000: ask the user to confirm again');
  const o={order_id:id(),...c,placed_at:+(now??new Date()),cancelled:false};
  u.orders.set(o.order_id,o);u.cart={};u.previews.clear();return track(u,o,now);
}
const STEPS=['PLACED','ACCEPTED','PREPARING','OUT_FOR_DELIVERY','DELIVERED'];
const order=(u,oid)=>u.orders.get(oid)??fail('Order not found');
export function track(u,{order_id},now){const o=order(u,order_id);
  return {order_id,total:o.total,items:o.items,status:o.cancelled?'CANCELLED':STEPS[Math.min(4,Math.floor((+(now??new Date())-o.placed_at)/3e4))]}}
export function cancel(u,a,now){if(!['PLACED','ACCEPTED'].includes(track(u,a,now).status))fail('Too late to cancel');
  order(u,a.order_id).cancelled=true;return track(u,a,now)}
