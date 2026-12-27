import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowRight, ChevronDown, Leaf, MapPin, Search, ShoppingBag, Sparkles, Star, UtensilsCrossed } from "lucide-react";
import { z } from "zod";

import { DishCard } from "@/components/dish-card";
import { cities, cuisines, dishes } from "@/data/menu";

const browseSearchSchema = z.object({
  category: z.string().optional(),
  q: z.string().optional(),
});

const categories = [
  { label: "All plates", icon: "✦", tone: "all" },
  ...cuisines.map((label) => ({ label, icon: "🍴", tone: "leaf" })),
  { label: "Saved", icon: "♡", tone: "rose" },
];

export const Route = createFileRoute("/")({
  validateSearch: browseSearchSchema,
  ssr: false,
  head: () => ({
    meta: [
      { title: "Twiggy Genie — Your neighborhood, served" },
      { name: "description", content: "Discover delicious neighborhood food with Twiggy Genie. Explore Hyderabad favorites and meet your next meal in a little 3D magic." },
      { property: "og:title", content: "Twiggy Genie — Your neighborhood, served" },
      { property: "og:description", content: "Meet your next favorite neighborhood meal." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const heroSources = [
  "/photos/biryani-pot.jpg",
  "https://commons.wikimedia.org/wiki/Special:FilePath/Kalyani%20Biriyani.jpg?width=1200",
  "https://commons.wikimedia.org/wiki/Special:FilePath/Sindhi%20Biryani.JPG?width=1200",
];

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none">
        <path d="M30.6 8.5c-10.2.2-17.2 3.3-19.4 9.2-1.6 4.2.6 8.7 4.8 9.5 6.8 1.3 14.1-7.5 14.6-18.7Z" fill="currentColor" />
        <path d="M9.8 32.2c4.4-8.8 9.1-12.4 15.9-16.5" stroke="var(--background)" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M11.5 17.7c4.2-.5 7.3.8 9.1 3.7M18.5 12.5c3.4-.2 6.1 1 7.8 3.5" stroke="var(--background)" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [queryInput, setQueryInput] = useState(search.q ?? "");
  const [favorites, setFavorites] = useState<Set<string>>(() => new Set());
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [heroIndex, setHeroIndex] = useState(0);
  const [city, setCity] = useState("Hyderabad");
  const [picked, setPicked] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const activeCategory = search.category ?? "All plates";
  const cartItems = useMemo(
    () => dishes.flatMap((dish) => {
      const quantity = cart[dish.id] ?? 0;
      return quantity > 0 ? [{ dish, quantity }] : [];
    }),
    [cart],
  );
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.dish.price * item.quantity, 0);
  const visibleDishes = useMemo(() => {
    const query = (search.q ?? "").trim().toLowerCase();
    const matches = dishes.filter((dish) => {
      if (dish.city !== city) return false;
      const categoryMatches = activeCategory === "All plates"
        || (activeCategory === "Saved" ? favorites.has(dish.base) : dish.category === activeCategory);
      const queryMatches = !query || `${dish.name} ${dish.restaurant} ${dish.category}`.toLowerCase().includes(query);
      return categoryMatches && queryMatches;
    });
    const groups = new Map<string, typeof dishes>();
    for (const dish of matches) groups.set(dish.base, [...(groups.get(dish.base) ?? []), dish]);
    return [...groups.values()].map((list) => list.sort((a, b) => Number(b.open) - Number(a.open) || b.rating - a.rating));
  }, [activeCategory, favorites, search.q, city]);

  const updateCategory = (category: string) => {
    navigate({ search: (previous) => ({ ...previous, category: category === "All plates" ? undefined : category }) })
      .catch(() => setToast("That filter could not be opened. Please try again."));
  };

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate({ search: (previous) => ({ ...previous, q: queryInput.trim() || undefined }) })
      .catch(() => setToast("That search could not be opened. Please try again."));
  };

  const toggleFavorite = (dishId: string) => {
    setFavorites((current) => {
      const next = new Set(current);
      if (next.has(dishId)) next.delete(dishId);
      else next.add(dishId);
      return next;
    });
  };

  const addToCart = (dishId: string) => {
    const dish = dishes.find((item) => item.id === dishId);
    if (!dish) return;
    setCart((current) => ({ ...current, [dishId]: (current[dishId] ?? 0) + 1 }));
    setToast(`${dish.name} added to your cart`);
  };

  const updateQuantity = (dishId: string, change: number) => {
    setCart((current) => {
      const nextQuantity = (current[dishId] ?? 0) + change;
      const next = { ...current };
      if (nextQuantity <= 0) delete next[dishId];
      else next[dishId] = nextQuantity;
      return next;
    });
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#browse">Skip to the menu</a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#top" aria-label="Twiggy Genie home">
            <BrandMark />
            <span className="brand-copy"><strong>twiggy</strong><small>GENIE</small></span>
          </a>
          <nav className="main-nav" aria-label="Main navigation">
            <a className="nav-link nav-link-active" href="#browse">Discover</a>
            <a className="nav-link" href="#how-it-works">How it works</a>
            <a className="nav-link" href="#local-favorites">Local favorites</a>
          </nav>
          <div className="header-actions">
            <div className="delivery-chip" aria-label="Delivery location: Hyderabad">
              <MapPin size={16} aria-hidden="true" />
              <span><small>Delivering to</small><strong>Hyderabad</strong></span>
              <ChevronDown size={15} aria-hidden="true" />
            </div>
            <button className="cart-trigger" type="button" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${cartCount} items`}>
              <ShoppingBag size={18} aria-hidden="true" />
              <span>Cart</span>
              <span className="cart-count">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="page-content">
        <section className="hero-panel" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="hero-kicker"><Sparkles size={14} aria-hidden="true" /> GOOD FOOD, A LITTLE CLOSER</div>
            <h1 id="hero-title">Your next favorite,<br /><em>just a little magic</em><br />away.</h1>
            <p className="hero-description">A world of neighborhood flavor, made for the way you feel today.</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#browse">Find your flavor <ArrowRight size={17} aria-hidden="true" /></a>
              <span className="hero-note"><span className="note-dot" /> A little local love in every order</span>
            </div>
            <div className="hero-proof">
              <div className="proof-stars"><Star size={15} fill="currentColor" /><Star size={15} fill="currentColor" /><Star size={15} fill="currentColor" /><Star size={15} fill="currentColor" /><Star size={15} fill="currentColor" /></div>
              <span>Thoughtful picks, right around the corner</span>
            </div>
          </div>
          <div className="hero-art">
            <div className="hero-art-wash" aria-hidden="true" />
            <div className="hero-orbit hero-orbit-one" aria-hidden="true" />
            <div className="hero-orbit hero-orbit-two" aria-hidden="true" />
            <div className="hero-food-label"><span className="label-pulse" /> TODAY’S LITTLE JOY</div>
            <div className="hero-photo"><img className="dish-photo" src={heroSources[heroIndex]} alt="Biryani" onError={() => setHeroIndex((i) => Math.min(i + 1, heroSources.length - 1))} /></div>
            <div className="hero-dish-card">
              <div className="hero-dish-card-top"><span className="dish-type-pill"><Leaf size={13} aria-hidden="true" /> VEGETARIAN</span><span className="hero-rating"><Star size={14} fill="currentColor" aria-hidden="true" /> 4.8</span></div>
              <strong>Veg Dum Biryani</strong>
              <span>Urban Express 28 <i>·</i> ₹272</span>
              <button type="button" onClick={() => addToCart("D0690")} aria-label="Add Veg Dum Biryani to cart">Add this favorite <ArrowRight size={15} aria-hidden="true" /></button>
            </div>
            <div className="hero-side-note"><span className="side-note-icon">✧</span><span>comfort<br />in a bowl</span></div>
          </div>
        </section>

        <section id="how-it-works" className="promise-row" aria-label="Twiggy Genie highlights">
          <div className="promise-item"><span className="promise-icon promise-icon-leaf"><Leaf size={19} aria-hidden="true" /></span><span><strong>Made for your mood</strong><small>Find a plate that feels right</small></span></div>
          <span className="promise-separator" aria-hidden="true" />
          <div className="promise-item"><span className="promise-icon promise-icon-sun"><Sparkles size={18} aria-hidden="true" /></span><span><strong>Neighborhood favorites</strong><small>Local kitchens, lovely flavors</small></span></div>
          <span className="promise-separator" aria-hidden="true" />
          <div className="promise-item"><span className="promise-icon promise-icon-bowl"><UtensilsCrossed size={18} aria-hidden="true" /></span><span><strong>Know what’s inside</strong><small>Clear dish and dietary details</small></span></div>
        </section>

        <section id="browse" className="browse-section" aria-labelledby="browse-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">A GOOD PLACE TO START</p>
              <h2 id="browse-title">Find your <em>kind</em> of delicious.</h2>
              <p className="section-subtitle">A few lovely things cooking around Hyderabad.</p>
            </div>
            <div className="fresh-note"><span className="fresh-spark">✦</span><span>LOCAL<br />GOODNESS</span></div>
          </div>

          <div className="browse-toolbar">
            <div className="category-tabs" role="group" aria-label="Filter dishes by category">
              {categories.map((category) => (
                <button
                  key={category.label}
                  className={`category-tab ${activeCategory === category.label ? "category-tab-active" : ""}`}
                  type="button"
                  aria-pressed={activeCategory === category.label}
                  onClick={() => updateCategory(category.label)}
                >
                  <span className={`category-icon category-icon-${category.tone}`} aria-hidden="true">{category.icon}</span>
                  {category.label}
                </button>
              ))}
            </div>
            <form className="search-box" onSubmit={submitSearch} role="search">
              <Search size={17} aria-hidden="true" />
              <input aria-label="Search dishes and restaurants" placeholder="Try biryani, dosa, paneer…" value={queryInput} onChange={(event) => setQueryInput(event.target.value)} />
              <button type="submit" aria-label="Search menu"><ArrowRight size={16} aria-hidden="true" /></button>
            </form>
          </div>

          <div id="local-favorites" className="menu-title-row">
            <div><h3>{activeCategory === "All plates" ? "A little something for everyone" : activeCategory === "Saved" ? "Your saved favorites" : `${activeCategory}, made with love`}</h3><span>{visibleDishes.length} delicious {visibleDishes.length === 1 ? "find" : "finds"}</span></div>
            <select className="dish-option city-option" aria-label="City" value={city} onChange={(e) => setCity(e.target.value)}>{cities.map((c) => <option key={c}>{c}</option>)}</select>
          </div>

          {visibleDishes.length > 0 ? (
            <div className="dish-grid">
              {visibleDishes.map((options) => {
                const dish = options.find((o) => o.id === picked[o.base]) ?? options[0]!;
                return <DishCard key={dish.base} dish={dish} options={options} onSelect={(id) => setPicked((p) => ({ ...p, [dish.base]: id }))} quantity={cart[dish.id] ?? 0} isFavorite={favorites.has(dish.base)} onAdd={() => addToCart(dish.id)} onToggleFavorite={() => toggleFavorite(dish.base)} />;
              })}
            </div>
          ) : (
            <div className="empty-menu">
              <span className="empty-menu-icon">🍽️</span>
              <h3>No dishes found just yet</h3>
              <p>Try another search or take a look at all our lovely plates.</p>
              <button type="button" className="button button-soft" onClick={() => { setQueryInput(""); updateCategory("All plates"); }}>Show all dishes</button>
            </div>
          )}
        </section>

        <section className="closing-note" aria-label="A note from Twiggy Genie">
          <span className="closing-spark" aria-hidden="true">✦</span>
          <div><p className="eyebrow">A LITTLE NOTE</p><h2>Good food is always <em>personal.</em></h2><p>Tell Genie what you’re craving and let the next lovely thing find you.</p></div>
          <a className="button button-light" href="#browse">Explore the menu <ArrowRight size={16} aria-hidden="true" /></a>
        </section>
      </main>

      <footer className="site-footer">
        <a className="footer-brand" href="#top"><BrandMark /><span>twiggy genie</span></a>
        <span>Made for good days and very good dinners.</span>
        <a href="#browse">Back to the menu <ArrowDown size={14} aria-hidden="true" /></a>
      </footer>

      {cartOpen && (
        <div className="cart-layer">
          <button className="cart-backdrop" type="button" aria-label="Close cart" onClick={() => setCartOpen(false)} />
          <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
            <div className="drawer-heading"><div><p className="eyebrow">A GOOD CHOICE</p><h2 id="cart-title">Your little basket</h2></div><button className="drawer-close" type="button" aria-label="Close cart" onClick={() => setCartOpen(false)}>×</button></div>
            {cartItems.length > 0 ? (
              <>
                <div className="cart-lines">
                  {cartItems.map(({ dish, quantity }) => (
                    <div className="cart-line" key={dish.id}>
                      <span className={`cart-line-art dish-art--${dish.art}`} aria-hidden="true">{dish.emoji}</span>
                      <div className="cart-line-copy"><strong>{dish.name}</strong><small>{dish.restaurant}</small><b>₹{(dish.price * quantity).toLocaleString("en-IN")}</b></div>
                      <div className="quantity-control" aria-label={`${dish.name} quantity`}><button type="button" aria-label={`Remove one ${dish.name}`} onClick={() => updateQuantity(dish.id, -1)}>−</button><span>{quantity}</span><button type="button" aria-label={`Add one ${dish.name}`} onClick={() => updateQuantity(dish.id, 1)}>+</button></div>
                    </div>
                  ))}
                </div>
                <div className="cart-total"><span>Subtotal</span><strong>₹{cartTotal.toLocaleString("en-IN")}</strong></div>
                <p className="cart-demo-note">Your basket is a preview; connect Twiggy Genie ordering to place a live order.</p>
                <button className="button button-primary drawer-continue" type="button" onClick={() => setToast("Your basket is ready to connect to live checkout.")}>Continue exploring <ArrowRight size={17} aria-hidden="true" /></button>
              </>
            ) : (
              <div className="cart-empty"><span aria-hidden="true">🧺</span><h3>Your basket is waiting</h3><p>Add a neighborhood favorite and it will show up here.</p><button className="button button-primary" type="button" onClick={() => { setCartOpen(false); document.getElementById("browse")?.scrollIntoView({ behavior: "smooth" }); }}>Find a favorite <ArrowRight size={16} aria-hidden="true" /></button></div>
            )}
          </aside>
        </div>
      )}

      <div className={`toast-message ${toast ? "toast-message-visible" : ""}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
