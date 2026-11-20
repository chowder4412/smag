/**
 * seed-live-menu-catalog.mjs
 * Uploads all authentic foods for both Smag Kitchen and Other Kitchens directly into Firestore.
 * - Smag Kitchen (36 dishes) -> menu_items collection with restaurantId: "smag_kitchen"
 * - Partner Kitchens -> external_restaurants collection with status: "approved"
 * - Partner Kitchen Dishes -> external_menu_items collection with their restaurantId
 */

import { createRequire } from "module";
import { SMAG_KITCHEN_CATEGORIES, menuItemIdForDish } from "../src/lib/smagKitchenMenu.ts";

const require = createRequire(import.meta.url);
const fb = require("C:/Users/user/AppData/Roaming/npm/node_modules/firebase-tools");

const PROJECT_ID = "smag-12fe9";
const BASE_URL = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

async function getAccessToken() {
  const list = await fb.login.list();
  const refreshToken = list[0]?.tokens?.refresh_token;
  if (!refreshToken) throw new Error("No refresh token found in firebase-tools");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: "563584335869-fgrhgmd47bqnekij5i8b5pr03ho849e6.apps.googleusercontent.com",
      client_secret: "j9iVZfS8kkCEFUPaAeJV0sAi",
      refresh_token: refreshToken,
      grant_type: "refresh_token"
    })
  });
  const data = await res.json();
  if (!data.access_token) throw new Error("Token refresh failed: " + JSON.stringify(data));
  return data.access_token;
}

function toFirestoreFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) {
      fields[k] = { nullValue: null };
    } else if (typeof v === "string") {
      fields[k] = { stringValue: v };
    } else if (typeof v === "number") {
      if (Number.isInteger(v)) {
        fields[k] = { integerValue: String(v) };
      } else {
        fields[k] = { doubleValue: v };
      }
    } else if (typeof v === "boolean") {
      fields[k] = { booleanValue: v };
    } else if (Array.isArray(v)) {
      fields[k] = {
        arrayValue: {
          values: v.map((item) => {
            if (typeof item === "string") return { stringValue: item };
            if (typeof item === "number") return { integerValue: String(item) };
            if (typeof item === "object" && item !== null) return { mapValue: { fields: toFirestoreFields(item) } };
            return { stringValue: String(item) };
          })
        }
      };
    } else if (typeof v === "object") {
      fields[k] = { mapValue: { fields: toFirestoreFields(v) } };
    }
  }
  return fields;
}

async function upsertDoc(token, collection, id, data) {
  const url = `${BASE_URL}/${collection}/${encodeURIComponent(id)}`;
  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ fields: toFirestoreFields(data) })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to write ${collection}/${id}: ${res.status} ${errText}`);
  }
}

// ─── External Restaurants ──────────────────────────────────────────────────
const PARTNER_RESTAURANTS = [
  {
    id: "chicken_republic_vi",
    name: "Chicken Republic",
    cuisine: "Fast Food · Fried Chicken",
    imageUrl: "https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=800",
    rating: 4.2,
    reviewCount: 1840,
    deliveryMinutes: "20-30",
    deliveryFee: 500,
    minimumOrder: 2000,
    isOpen: true,
    status: "approved",
    latitude: 6.4281,
    longitude: 3.4219,
    address: "Victoria Island, Lagos",
    tags: ["Chicken", "Burgers", "Fast Food"]
  },
  {
    id: "dominos_lekki",
    name: "Domino's Pizza",
    cuisine: "Pizza · Italian-American",
    imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800",
    rating: 4.4,
    reviewCount: 2310,
    deliveryMinutes: "25-40",
    deliveryFee: 800,
    minimumOrder: 3500,
    isOpen: true,
    status: "approved",
    latitude: 6.4474,
    longitude: 3.4722,
    address: "Lekki Phase 1, Lagos",
    tags: ["Pizza", "Pasta", "Sides"]
  },
  {
    id: "kilimanjaro_ikeja",
    name: "Kilimanjaro",
    cuisine: "Nigerian Traditional",
    imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=800",
    rating: 4.5,
    reviewCount: 3120,
    deliveryMinutes: "30-45",
    deliveryFee: 600,
    minimumOrder: 2500,
    isOpen: true,
    status: "approved",
    latitude: 6.6018,
    longitude: 3.3515,
    address: "Ikeja, Lagos",
    tags: ["Nigerian", "Rice", "Soups", "Grills"]
  },
  {
    id: "the_place_surulere",
    name: "The Place",
    cuisine: "Nigerian · Grills",
    imageUrl: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=800",
    rating: 4.6,
    reviewCount: 4200,
    deliveryMinutes: "25-35",
    deliveryFee: 700,
    minimumOrder: 3000,
    isOpen: true,
    status: "approved",
    latitude: 6.5059,
    longitude: 3.3573,
    address: "Surulere, Lagos",
    tags: ["Nigerian", "Pepper Soup", "Grills", "Seafood"]
  },
  {
    id: "mr_biggs_maryland",
    name: "Mr. Bigg's",
    cuisine: "Fast Food · Pastries",
    imageUrl: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=800",
    rating: 4.0,
    reviewCount: 980,
    deliveryMinutes: "15-25",
    deliveryFee: 400,
    minimumOrder: 1500,
    isOpen: true,
    status: "approved",
    latitude: 6.5629,
    longitude: 3.3596,
    address: "Maryland, Lagos",
    tags: ["Fast Food", "Pies", "Snacks"]
  },
  {
    id: "nandos_vi",
    name: "Nando's",
    cuisine: "Peri-Peri Chicken",
    imageUrl: "https://images.unsplash.com/photo-1598514982901-3f3a5e5e5e5e?w=800",
    rating: 4.3,
    reviewCount: 1560,
    deliveryMinutes: "30-45",
    deliveryFee: 900,
    minimumOrder: 4000,
    isOpen: true,
    status: "approved",
    latitude: 6.4295,
    longitude: 3.4201,
    address: "Victoria Island, Lagos",
    tags: ["Chicken", "Peri-Peri", "Grills"]
  },
  {
    id: "ocean_basket_lekki",
    name: "Ocean Basket",
    cuisine: "Seafood · Mediterranean",
    imageUrl: "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800",
    rating: 4.7,
    reviewCount: 890,
    deliveryMinutes: "35-50",
    deliveryFee: 1200,
    minimumOrder: 6000,
    isOpen: true,
    status: "approved",
    latitude: 6.448,
    longitude: 3.475,
    address: "Lekki Phase 1, Lagos",
    tags: ["Seafood", "Fish", "Calamari"]
  },
  {
    id: "lartiste",
    name: "L'Artiste Bistro",
    cuisine: "Fine Dining · Modern Italian",
    imageUrl: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=800",
    rating: 4.9,
    reviewCount: 2100,
    deliveryMinutes: "25-35",
    deliveryFee: 1000,
    minimumOrder: 5000,
    isOpen: true,
    status: "approved",
    latitude: 6.4281,
    longitude: 3.4219,
    address: "Victoria Island, Lagos",
    tags: ["Fine Dining", "Steak", "Wine"]
  },
  {
    id: "luigi",
    name: "Luigi's Artisan",
    cuisine: "Wood-Fired Pizza",
    imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800",
    rating: 4.8,
    reviewCount: 1450,
    deliveryMinutes: "20-30",
    deliveryFee: 800,
    minimumOrder: 4000,
    isOpen: true,
    status: "approved",
    latitude: 6.4474,
    longitude: 3.4722,
    address: "Lekki Phase 1, Lagos",
    tags: ["Pizza", "Pasta", "Calzone"]
  },
  {
    id: "ocean_garden",
    name: "Ocean Garden",
    cuisine: "Fresh Seafood & Bowls",
    imageUrl: "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=800",
    rating: 4.9,
    reviewCount: 1620,
    deliveryMinutes: "20-30",
    deliveryFee: 900,
    minimumOrder: 4500,
    isOpen: true,
    status: "approved",
    latitude: 6.448,
    longitude: 3.475,
    address: "Lekki Phase 1, Lagos",
    tags: ["Seafood", "Poke", "Healthy"]
  }
];

// ─── External Menu Items ──────────────────────────────────────────────────
const PARTNER_MENU_ITEMS = [
  // Chicken Republic
  { id: "cr_full_chicken", restaurantId: "chicken_republic_vi", name: "Full Chicken", description: "Whole roasted rotisserie chicken with signature house sides", price: 8500, category: "Chicken", imageUrl: "https://images.unsplash.com/photo-1598514982901-3f3a5e5e5e5e?w=400", available: true },
  { id: "cr_burger", restaurantId: "chicken_republic_vi", name: "Crispy Chicken Burger", description: "Crispy fried chicken fillet in a toasted sesame bun with spicy mayo", price: 2800, category: "Burgers", imageUrl: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400", available: true },
  { id: "cr_chips_combo", restaurantId: "chicken_republic_vi", name: "Quarter Chicken & Chips", description: "Quarter rotisserie chicken served with seasoned crinkle-cut fries", price: 3500, category: "Combos", imageUrl: "https://images.unsplash.com/photo-1626645738196-c2a7c87a8f58?w=400", available: true },
  { id: "cr_coleslaw", restaurantId: "chicken_republic_vi", name: "Creamy Coleslaw", description: "Chilled fresh cabbage and carrot salad in creamy dressing", price: 800, category: "Sides", imageUrl: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400", available: true },

  // Domino's
  { id: "dom_pepperoni", restaurantId: "dominos_lekki", name: "Pepperoni Passion", description: "Double pepperoni on rich tomato herb sauce with mozzarella", price: 7500, category: "Pizzas", imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400", available: true },
  { id: "dom_veggie", restaurantId: "dominos_lekki", name: "Veggie Supreme", description: "Sweet peppers, red onions, mushrooms and sweetcorn on mozzarella", price: 6800, category: "Pizzas", imageUrl: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400", available: true },
  { id: "dom_garlic_bread", restaurantId: "dominos_lekki", name: "Garlic Baguette Bread", description: "Toasted baguette filled with garlic herb parsley butter", price: 1800, category: "Sides", imageUrl: "https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?w=400", available: true },
  { id: "dom_wings", restaurantId: "dominos_lekki", name: "BBQ Chicken Wings", description: "6 tender wings tossed in sticky smoky BBQ glaze", price: 4200, category: "Sides", imageUrl: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400", available: true },

  // Kilimanjaro
  { id: "kili_jollof", restaurantId: "kilimanjaro_ikeja", name: "Jollof Rice & Roasted Chicken", description: "Nigerian party jollof served with spiced roasted chicken and fried plantain", price: 3500, category: "Rice", imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=400", available: true },
  { id: "kili_egusi", restaurantId: "kilimanjaro_ikeja", name: "Egusi Soup & Pounded Yam", description: "Rich melon seed soup with assorted meat, stockfish and pounded yam", price: 4200, category: "Soups", imageUrl: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400", available: true },
  { id: "kili_suya", restaurantId: "kilimanjaro_ikeja", name: "Beef Suya Platter", description: "Tender grilled beef slices rubbed with yaji spice, onions and fresh tomatoes", price: 5500, category: "Grills", imageUrl: "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=400", available: true },
  { id: "kili_peppersoup", restaurantId: "kilimanjaro_ikeja", name: "Catfish Pepper Soup", description: "Fresh catfish in spicy aromatic broth with local herbs", price: 4800, category: "Soups", imageUrl: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400", available: true },

  // The Place
  { id: "place_tilapia", restaurantId: "the_place_surulere", name: "Grilled Whole Tilapia", description: "Fresh tilapia fish seasoned and charcoal-grilled with pepper sauce and dodo", price: 6500, category: "Seafood", imageUrl: "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=400", available: true },
  { id: "place_fried_rice", restaurantId: "the_place_surulere", name: "Special Fried Rice Combo", description: "Fried rice with chicken, gizzard, and moi moi", price: 4000, category: "Rice", imageUrl: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=400", available: true },
  { id: "place_onugbu", restaurantId: "the_place_surulere", name: "Ofe Onugbu (Bitterleaf)", description: "Authentic Anambra bitterleaf soup with goat meat, beef, and dried fish", price: 4500, category: "Soups", imageUrl: "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400", available: true },

  // Ocean Basket
  { id: "ob_calamari", restaurantId: "ocean_basket_lekki", name: "Golden Calamari Rings", description: "Tender flash-fried calamari tubes and rings with tartare dip", price: 8500, category: "Starters", imageUrl: "https://images.unsplash.com/photo-1559339352-11d035aa65de?w=400", available: true },
  { id: "ob_prawns", restaurantId: "ocean_basket_lekki", name: "Grilled Tiger Prawns", description: "12 butterflied queen prawns grilled in lemon garlic butter sauce", price: 14500, category: "Mains", imageUrl: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400", available: true },
  { id: "ob_fish_chips", restaurantId: "ocean_basket_lekki", name: "Classic Fish & Chips", description: "Crisp hake fillet served with hand-cut fries and tartare sauce", price: 9800, category: "Mains", imageUrl: "https://images.unsplash.com/photo-1550547660-d9450f859349?w=400", available: true },

  // L'Artiste Bistro
  { id: "lartiste_burrata", restaurantId: "lartiste", name: "Burrata di Puglia", description: "Creamy burrata with heirloom tomatoes, basil pesto and aged balsamic", price: 18500, category: "Appetizers", imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuD0qOKoHqMsh99VJhXCeCst5SaPHT2_b-qgRJJL8LWk0PxgRvDqLsdt01RVWGrpa15cmgCzpsmkxeEZjJgJY_qXQNkOO3naOil9KZMJfwU4JsYsIjajITjnb82Qsir6zU0ua9QM6GLDPr7QXZjnBgv8-SZdcwFbpPUU9B7t_KRQtyvrouIWn9YJ-HyulZBBUHYFpVozfp_vNILn0x7Mnk5KYqelbCyoOUiK-pERwECzQA8_Ig3BRI8WBPpHAMAk8eNspRb1AvCBp9Nj", available: true },
  { id: "lartiste_scallops", restaurantId: "lartiste", name: "Pan-Seared Scallops", description: "Hokkaido scallops with pea puree and pancetta soil", price: 22000, category: "Appetizers", imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuA9G2YarreYdBkSc_DEkLtBysdSu0YDQamPvHEz11eSZ4-x39iwGEYBs-1sajhVOrVPg6ozDHI2WuM0egFDolwSnwXTR-k2jlCEqfZpa2ihy9DRmOigOcEo9k0F2XKKF2HZSbFz8PAsva1rqla02ogsXQU5vqgnR1bZamqEnw7eJkMWAkoxMlujDRQIYr9sgXB-K5yE1Df5iBX4CTpgnk3uqBCEy8VIdycgh7vqTGEcyf6brAbEY_39-HRGsEiyRn8nzPDx3gvvvpap", available: true },
  { id: "lartiste_wagyu", restaurantId: "lartiste", name: "The Truffle Wagyu", description: "Double-aged wagyu beef, black truffle aioli and aged gruyere on charcoal bun", price: 24500, category: "Main Course", imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCWOHLD5Nups6r9qw5qra--OVwW76VlM_6hu2LxYMiBaw0H64XQ7UmJNcgDLjA0uTcHkDZ9V3wnQUf0YEcAN0xMfEmepODlV4MNpZhdW0KX-4ik6HaO88UmzZAnz9QYPjPgopqzPxhWocOp0uuthLTORIIfibyeg5xdy-5LJsONLYAZYMHnvZo0Op3tVkQtt56iOm6i9sA7ueDLB-mb2WOMZtFNyj42QAIohidoMnXHSNQ0FoXwKpnaU7nmVm6gWXkWFrsvy-f6QXzB", available: true },

  // Luigi's Artisan
  { id: "luigi_margherita", restaurantId: "luigi", name: "Heirloom Margherita", description: "San Marzano tomatoes, buffalo mozzarella and extra virgin olive oil", price: 18500, category: "Pizzas", imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuC-3O621cHBTCUg7WKzScZDG9dmdLmSdbFPGPsIKJ1q3OJy1jzIHDVIXcQ0IoORkyTCXenmOtZYgfkiVMLFXPgkt7e0hY2KQ5xgCKtPfuiVN_5v1QLBAC5dXhq1-JEORIqCE8RwA6SkPMktwb83HYufs36ZtVTekVuq1whVsAo8DVyAD9NrnGcb1sBWzvQY2ibo75_alOuxdyhJiXr0V8QVHjSg9vR5mthKfRp3yP02SolwgY-BXsg5UWe-IwG4H_i3oCdmMtABhq44", available: true },
  { id: "luigi_diavola", restaurantId: "luigi", name: "Spicy Honey Diavola", description: "Spicy salami, Calabrian chili and hot honey drizzle", price: 21000, category: "Pizzas", imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCwAJ3sy0lie3PRQO0cH1_-QNpmjhPPb_Z3KsUCa-hpMKqX3sIjBRdZbQZWsOrAWuf1oRqwrPApKJ__2fov2mu3kjSGY48wSmgJZIDtYiEo_PgoiErfKcYiH50N7jk3gnpOXjUc6PDHIJOENSJcHZdlfk2xBbhtfV2KJNgjfg8-VfNRMNyw3X8fLK5i4aZpYcDz_c2POPhRcYZlPQOt-kme-HFDTqiafhu20OgZmJclLfDso0GTRfTM3skBhZV-gzAiIPqPJSx4dFGL", available: true },

  // Ocean Garden
  { id: "og_salmon_poke", restaurantId: "ocean_garden", name: "Wild Salmon Poke Bowl", description: "Fresh Norwegian salmon, edamame, mango salsa, wakame and sesame ponzu dressing", price: 18500, category: "Healthy", imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuB8DPRc_MITuKljSZXM4NsBOjJgRK0t9s7bWD7BYy-kItNdml6iABjHm4L_N4VZ1sk4yA2BT2O3cYVZpM2-YeR5MTKYDbR7KuqgzRwbKrF2RoWQhto3n0t1OSBmJZUVZuPGDt6fSQr24mCA3WgM2-RcdtGHkMMhUlfCZkRVlVx_SD-7Oz0asHPHuIXTTlisuJb9RardMiK7-x26HzDs1sSKWEw6Yru3gvyBGUaYcvdNGH0pq3buvHLpw7_zuLH0aBEoXZGREHB_rAqa", available: true }
];

async function main() {
  console.log("🚀 Authenticating with Firebase...");
  const token = await getAccessToken();
  console.log("✅ Authenticated successfully.");

  // 1. Upload Smag Kitchen dishes (all 36 dishes from SMAG_KITCHEN_CATEGORIES)
  console.log("\n🍲 Uploading Smag Kitchen menu items into 'menu_items' collection...");
  let smagCount = 0;
  for (const category of SMAG_KITCHEN_CATEGORIES) {
    for (const dish of category.dishes) {
      const docId = menuItemIdForDish(dish.name);
      await upsertDoc(token, "menu_items", docId, {
        restaurantId: "smag_kitchen",
        name: dish.name,
        description: dish.description,
        price: dish.priceValue,
        category: category.label,
        imageUrl: dish.image,
        badge: dish.badge || "",
        available: true
      });
      smagCount++;
      process.stdout.write(`  [${smagCount}/36] Smag Kitchen: ${dish.name}\n`);
    }
  }
  console.log(`✅ Uploaded ${smagCount} Smag Kitchen dishes.`);

  // 2. Upload Partner Restaurants
  console.log("\n🏪 Uploading Partner Restaurants into 'external_restaurants' collection...");
  for (const r of PARTNER_RESTAURANTS) {
    await upsertDoc(token, "external_restaurants", r.id, r);
    console.log(`  ✓ Restaurant: ${r.name} (${r.cuisine})`);
  }
  console.log(`✅ Uploaded ${PARTNER_RESTAURANTS.length} partner restaurants.`);

  // 3. Upload Partner Dishes
  console.log("\n🍕 Uploading Partner Menu Items into 'external_menu_items' collection...");
  for (let i = 0; i < PARTNER_MENU_ITEMS.length; i++) {
    const item = PARTNER_MENU_ITEMS[i];
    await upsertDoc(token, "external_menu_items", item.id, item);
    console.log(`  ✓ [${i + 1}/${PARTNER_MENU_ITEMS.length}] ${item.name} (${item.restaurantId})`);
  }
  console.log(`✅ Uploaded ${PARTNER_MENU_ITEMS.length} partner menu items.`);

  console.log("\n🎉 ALL FOOD CATALOGS ARE LIVE IN FIRESTORE!");
  console.log("You can now manage, add, modify and delete any item directly from 'smag_business'!");
}

main().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
