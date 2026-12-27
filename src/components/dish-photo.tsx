import { useEffect, useState } from "react";

const titles: Record<string, string> = {"Biryani pot": "Biryani handi","Hyderabadi Chicken Biryani": "Hyderabadi biryani", "Veg Dum Biryani": "Biryani", "Mysore Masala Dosa": "Masala dosa", "Chettinad Chicken": "Chicken Chettinad", "Paneer Tikka Salad": "Paneer tikka", "Mutton Biryani": "Mutton Biryani", "Masala Dosa": "Masala Dosa", "Crab Masala": "Crab meat", "Idli Sambar": "Idli", "Millet Khichdi": "Khichdi", "Grilled Chicken Bowl": "Chicken as food", "Rava Upma": "Upma", "Veg Thali": "Veg Thali", "Lemon Rice": "Lemon Rice", "Egg Biryani": "Egg Biryani", "Fish Fry": "Fried fish", "Paneer Biryani": "Paneer Biryani", "Quinoa Salad": "Quinoa", "Sprouts Chaat": "Sprouting", "Prawn Curry": "Shrimp and prawn as food", "Medu Vada": "Medu Vada"};

type Photo = { src: string; page: string };

// Photo URL -> dish that owns it, so two dishes never show the same picture.
const claimed = new Map<string, string>();

/** Real food photo from Wikipedia; the emoji stays if none loads. */
export function DishPhoto({ name, emoji }: { name: string; emoji: string }) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    const key = name.replace(/\s*\([^)]*\)/g, "");
    // The Wikipedia article's lead picture; fall back to a search if the title has none.
    const load = async (params: string) => {
      const r = await fetch(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages|info&inprop=url&piprop=thumbnail&pithumbsize=800&${params}`, { signal: stop.signal });
      const pages = Object.values((await r.json()).query?.pages ?? {}) as { fullurl: string; thumbnail?: { source: string } }[];
      const page = pages.find((p) => p.thumbnail && (claimed.get(p.thumbnail.source) ?? key) === key);
      if (page) claimed.set(page.thumbnail!.source, key);
      return page ? { src: page.thumbnail!.source, page: page.fullurl } : null;
    };
    // 1) your own file in public/photos, 2) Commons "Quality images", 3) Wikipedia.
    const slug = key.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const local = () => new Promise<Photo | null>((done) => {
      const img = new Image();
      img.onload = () => done({ src: img.src, page: "" });
      img.onerror = () => done(null);
      img.src = `/photos/${slug}.jpg`;
    });
    const commons = async () => {
      const r = await fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=8&gsrsearch=${encodeURIComponent(`${titles[key] ?? key} filetype:bitmap incategory:"Quality images"`)}&prop=imageinfo&iiprop=url&iiurlwidth=1000`, { signal: stop.signal });
      type Hit = { index: number; imageinfo?: { thumburl: string; descriptionurl: string }[] };
      const hits = (Object.values((await r.json()).query?.pages ?? {}) as Hit[]).sort((a, b) => a.index - b.index);
      const hit = hits.map((h) => h.imageinfo?.[0]).find((i) => i && (claimed.get(i.thumburl) ?? key) === key);
      if (!hit) return null;
      claimed.set(hit.thumburl, key);
      return { src: hit.thumburl, page: hit.descriptionurl };
    };
    local()
      .then(async (found) => found ?? (await commons().catch(() => null)))
      .then(async (found) => found ?? (await load(`titles=${encodeURIComponent(titles[key] ?? key)}`)))
      .then(async (found) => found ?? (await load(`generator=search&gsrlimit=3&gsrsearch=${encodeURIComponent(`${key} dish`)}`)))
      .then((found) => found && setPhoto(found))
      .catch(() => {});
    return () => stop.abort();
  }, [name]);

  if (!photo) return <span className="art-food-emoji" aria-hidden="true">{emoji}</span>;
  return (
    <>
      <img className="dish-photo" src={photo.src} alt={name} loading="lazy" onError={() => setPhoto(null)} />
      {photo.page && <a className="dish-photo-credit" href={photo.page} target="_blank" rel="noopener noreferrer" title="Photo source and licence">i</a>}
    </>
  );
}
