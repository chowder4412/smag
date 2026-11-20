// scripts/setup-business-personas.mjs
import { createRequire } from "module";

const require = createRequire(import.meta.url);
const fb = require("C:/Users/user/AppData/Roaming/npm/node_modules/firebase-tools");

const API_KEY = "AIzaSyDzEGmVDUdqacrX34dUZWMVDSK7iihewuA";
const PROJECT_ID = "smag-12fe9";
const BASE_FIRESTORE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

async function getAdminToken() {
  const list = await fb.login.list();
  const refreshToken = list[0]?.tokens?.refresh_token;
  if (!refreshToken) throw new Error("No refresh token found");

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
  return data.access_token;
}

async function getOrCreateAuthUser(email, password) {
  // Try signup
  const signupRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true })
  });
  const signupData = await signupRes.json();
  if (signupData.localId) return signupData.localId;

  // If email exists, sign in to get localId
  const signinRes = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, returnSecureToken: true })
  });
  const signinData = await signinRes.json();
  if (signinData.localId) return signinData.localId;

  throw new Error(`Failed to get/create user ${email}: ` + JSON.stringify(signinData));
}

function toFirestoreFields(obj) {
  const fields = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) {
      fields[k] = { nullValue: null };
    } else if (typeof v === "string") {
      fields[k] = { stringValue: v };
    } else if (typeof v === "number") {
      if (Number.isInteger(v)) fields[k] = { integerValue: String(v) };
      else fields[k] = { doubleValue: v };
    } else if (typeof v === "boolean") {
      fields[k] = { booleanValue: v };
    } else if (Array.isArray(v)) {
      fields[k] = { arrayValue: { values: v.map((item) => toFirestoreFields({ x: item }).x) } };
    }
  }
  return fields;
}

async function writeDoc(adminToken, collectionPath, docId, data) {
  const url = `${BASE_FIRESTORE}/${collectionPath}/${encodeURIComponent(docId)}`;
  const body = { fields: toFirestoreFields(data) };
  const res = await fetch(url, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${adminToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });
  if (!res.ok) {
    const txt = await res.text();
    console.error(`Failed to write ${collectionPath}/${docId}:`, txt);
  } else {
    console.log(`Successfully wrote ${collectionPath}/${docId}`);
  }
}

async function main() {
  console.log("Getting admin token...");
  const adminToken = await getAdminToken();

  // 1. Smag Kitchen user
  console.log("Setting up smagkitchen@smag.com...");
  const smagUid = await getOrCreateAuthUser("smagkitchen@smag.com", "Smag12345!");
  console.log("Smag Kitchen UID:", smagUid);
  await writeDoc(adminToken, "kitchen_owners", smagUid, {
    email: "smagkitchen@smag.com",
    name: "Smag Kitchen Head Chef",
    restaurantId: "smag_kitchen",
    restaurantName: "Smag Kitchen",
    role: "kitchen_owner",
    status: "active"
  });

  // 2. Chloe's Kitchen user
  console.log("Setting up chloekitchen@smag.com...");
  const chloeUid = await getOrCreateAuthUser("chloekitchen@smag.com", "Chloe12345!");
  console.log("Chloe's Kitchen UID:", chloeUid);
  await writeDoc(adminToken, "kitchen_owners", chloeUid, {
    email: "chloekitchen@smag.com",
    name: "Chloe Vance",
    restaurantId: "chloe_kitchen",
    restaurantName: "Chloe's Kitchen",
    role: "kitchen_owner",
    status: "active"
  });

  // Ensure chloe_kitchen exists in external_restaurants
  await writeDoc(adminToken, "external_restaurants", "chloe_kitchen", {
    name: "Chloe's Kitchen",
    cuisine: "Gourmet Continental & Pastries",
    address: "Plot 14 Admiralty Way, Lekki Phase 1, Lagos",
    rating: 4.9,
    deliveryMinutes: 25,
    deliveryFee: 1200,
    isOpen: true,
    status: "approved",
    imageUrl: "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800"
  });

  // Seed dishes for chloe_kitchen
  const chloeDishes = [
    {
      id: "chloe_alfredo",
      name: "Chloe's Truffle Alfredo Pasta",
      description: "Handcrafted fettuccine with black truffle, aged parmesan, and cream sauce.",
      price: 14500,
      category: "Pasta & Mains",
      imageUrl: "https://images.unsplash.com/photo-1645112411341-6c4fd023714a?w=800",
      available: true,
      restaurantId: "chloe_kitchen",
      restaurantName: "Chloe's Kitchen"
    },
    {
      id: "chloe_waffles",
      name: "Crispy Buttermilk Chicken & Waffles",
      description: "Crispy southern fried chicken breast atop golden Belgian waffles with spicy maple glaze.",
      price: 9800,
      category: "Brunch Classics",
      imageUrl: "https://images.unsplash.com/photo-1562376552-0d160a2f238d?w=800",
      available: true,
      restaurantId: "chloe_kitchen",
      restaurantName: "Chloe's Kitchen"
    },
    {
      id: "chloe_french_toast",
      name: "Signature Berry Glazed French Toast",
      description: "Brioche french toast soaked in vanilla custard, topped with berry compote and mascarpone.",
      price: 6500,
      category: "Desserts & Pastries",
      imageUrl: "https://images.unsplash.com/photo-1484723091739-30a097e8f929?w=800",
      available: true,
      restaurantId: "chloe_kitchen",
      restaurantName: "Chloe's Kitchen"
    },
    {
      id: "chloe_salmon_bagel",
      name: "Smoked Salmon & Avocado Bagel",
      description: "Toasted everything bagel with Norwegian smoked salmon, capers, dill cream cheese, and avocado.",
      price: 11200,
      category: "Brunch Classics",
      imageUrl: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=800",
      available: true,
      restaurantId: "chloe_kitchen",
      restaurantName: "Chloe's Kitchen"
    }
  ];

  for (const dish of chloeDishes) {
    await writeDoc(adminToken, "external_menu_items", dish.id, dish);
  }

  // 3. Driver user
  console.log("Setting up driver@smag.com...");
  const driverUid = await getOrCreateAuthUser("driver@smag.com", "Driver12345!");
  console.log("Driver UID:", driverUid);

  // Setup roles/role_driver
  await writeDoc(adminToken, "roles", "role_driver", {
    name: "driver",
    permissions: ["business_access", "business_driver"]
  });

  // Setup employees/{driverUid}
  await writeDoc(adminToken, "employees", driverUid, {
    uid: driverUid,
    email: "driver@smag.com",
    name: "Sam Driver",
    roleId: "role_driver",
    status: "active"
  });

  console.log("All business personas successfully configured!");
}

main().catch(console.error);
