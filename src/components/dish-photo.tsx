import { useEffect, useState } from "react";

type Photo = { src: string; page: string };

/** Real food photo from Wikimedia Commons; the emoji stays if none loads. */
export function DishPhoto({ name, emoji }: { name: string; emoji: string }) {
  const [photo, setPhoto] = useState<Photo | null>(null);
  useEffect(() => {
    const query = name.replace(/\s*\(.*\)$/, "");
    const stop = new AbortController();
    fetch(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrnamespace=6&gsrlimit=20&prop=imageinfo&iiprop=url|mime&iiurlwidth=700&gsrsearch=${encodeURIComponent(`${query} food filetype:bitmap`)}`, { signal: stop.signal })
      .then((r) => r.json())
      .then((json) => {
        const pages = Object.values(json.query?.pages ?? {}) as { index: number; imageinfo?: { mime: string; thumburl: string; descriptionurl: string }[] }[];
        const found = pages.sort((a, b) => a.index - b.index).map((p) => p.imageinfo?.[0]).find((i) => i?.mime === "image/jpeg");
        if (found) setPhoto({ src: found.thumburl, page: found.descriptionurl });
      })
      .catch(() => {});
    return () => stop.abort();
  }, [name]);

  if (!photo) return <span className="art-food-emoji" aria-hidden="true">{emoji}</span>;
  return (
    <>
      <img className="dish-photo" src={photo.src} alt={name} loading="lazy" onError={() => setPhoto(null)} />
      <a className="dish-photo-credit" href={photo.page} target="_blank" rel="noopener noreferrer" title="Photo source and licence">i</a>
    </>
  );
}
