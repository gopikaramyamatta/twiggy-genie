import { Heart, Plus, Star } from "lucide-react";

import { DishPhoto } from "@/components/dish-photo";
import type { Dish } from "@/data/menu";

type DishCardProps = {
  dish: Dish;
  quantity: number;
  isFavorite: boolean;
  onAdd: () => void;
  onToggleFavorite: () => void;
  options: Dish[];
  onSelect: (id: string) => void;
};

export function DishCard({ dish, quantity, isFavorite, onAdd, onToggleFavorite, options, onSelect }: DishCardProps) {
  const dietaryLabel = dish.vegType === "veg" ? "VEG" : dish.vegType === "egg" ? "EGG" : "NON-VEG";
  const dietaryClass = dish.vegType === "veg" ? "diet-mark-veg" : dish.vegType === "egg" ? "diet-mark-egg" : "diet-mark-nonveg";
  const allergenText = dish.allergens.length > 0 ? `Contains ${dish.allergens.map((allergen) => allergen.replaceAll("_", " ")).join(", ")}` : "No allergens listed";

  return (
    <article className="dish-card">
      <div className={`dish-art dish-art--${dish.art}`}>
        <span className="art-halo" aria-hidden="true" />
        <span className="art-orbit" aria-hidden="true" />
        <DishPhoto name={dish.name} emoji={dish.emoji} />
        <span className="dish-badge"><span className="badge-star">✦</span>{dish.badge}</span>
        <button className={`favorite-button ${isFavorite ? "favorite-button-active" : ""}`} type="button" onClick={onToggleFavorite} aria-label={`${isFavorite ? "Remove" : "Save"} ${dish.name} ${isFavorite ? "from" : "to"} favorites`} aria-pressed={isFavorite}>
          <Heart size={17} fill={isFavorite ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      </div>
      <div className="dish-card-content">
        <div className="dish-card-meta"><span className={`diet-mark ${dietaryClass}`} aria-label={dietaryLabel} title={dietaryLabel}><i /></span><span>{dish.category}</span><span className="meta-divider">·</span><span>{dish.prepMinutes} min prep</span></div>
        <div className="dish-name-line"><h3>{dish.base}</h3><span className="dish-rating"><Star size={13} fill="currentColor" aria-hidden="true" />{dish.rating.toFixed(1)}</span></div>
        <p className="dish-restaurant">{dish.restaurant}<span> · </span><span>{dish.spiceLevel >= 4 ? "Extra spicy" : dish.spiceLevel >= 3 ? "Medium spice" : "Mild"}</span><span> · </span>{allergenText}</p>
        <select className="dish-option" aria-label={`Choose restaurant for ${dish.base}`} value={dish.id} onChange={(e) => onSelect(e.target.value)}>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name} · {o.restaurant} · ₹{o.price}{o.open ? "" : " (closed)"}</option>)}
        </select>
        <div className="dish-card-footer"><strong className="dish-price">₹{dish.price.toLocaleString("en-IN")}</strong><button className={`add-button ${quantity > 0 ? "add-button-added" : ""}`} type="button" disabled={!dish.open} onClick={onAdd} aria-label={`Add ${dish.name} to cart`}><Plus size={16} aria-hidden="true" />{!dish.open ? "Closed" : quantity > 0 ? `Add more · ${quantity}` : "Add"}</button></div>
      </div>
    </article>
  );
}