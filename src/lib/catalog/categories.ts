/**
 * Store catalogue categories (single-seller storefront).
 * 50 curated categories for the Moroccan market. Slugs are unique, lowercase,
 * hyphenated and used in URLs.
 */

export interface StoreCategory {
  name: string;
  slug: string;
}

export const STORE_CATEGORIES: StoreCategory[] = [
  { name: "Phones & Tablets", slug: "phones-tablets" },
  { name: "Laptops & Computers", slug: "laptops-computers" },
  { name: "TVs & Home Cinema", slug: "tvs-home-cinema" },
  { name: "Audio & Headphones", slug: "audio-headphones" },
  { name: "Cameras & Photography", slug: "cameras-photography" },
  { name: "Video Games & Consoles", slug: "video-games-consoles" },
  { name: "Smart Home & Security", slug: "smart-home-security" },
  { name: "Wearables", slug: "wearables" },
  { name: "Men's Fashion", slug: "mens-fashion" },
  { name: "Women's Fashion", slug: "womens-fashion" },
  { name: "Kids' Fashion", slug: "kids-fashion" },
  { name: "Shoes & Sneakers", slug: "shoes-sneakers" },
  { name: "Bags & Luggage", slug: "bags-luggage" },
  { name: "Watches", slug: "watches" },
  { name: "Jewelry & Accessories", slug: "jewelry-accessories" },
  { name: "Beauty & Skincare", slug: "beauty-skincare" },
  { name: "Haircare", slug: "haircare" },
  { name: "Fragrances", slug: "fragrances" },
  { name: "Makeup", slug: "makeup" },
  { name: "Health & Wellness", slug: "health-wellness" },
  { name: "Groceries", slug: "groceries" },
  { name: "Beverages", slug: "beverages" },
  { name: "Home & Kitchen", slug: "home-kitchen" },
  { name: "Furniture", slug: "furniture" },
  { name: "Bedding & Bath", slug: "bedding-bath" },
  { name: "Home Decor", slug: "home-decor" },
  { name: "Lighting", slug: "lighting" },
  { name: "Garden & Outdoor", slug: "garden-outdoor" },
  { name: "Kitchen Appliances", slug: "kitchen-appliances" },
  { name: "Laundry & Cleaning", slug: "laundry-cleaning" },
  { name: "Sports & Fitness", slug: "sports-fitness" },
  { name: "Outdoor & Camping", slug: "outdoor-camping" },
  { name: "Bikes & Cycling", slug: "bikes-cycling" },
  { name: "Gym Equipment", slug: "gym-equipment" },
  { name: "Baby & Kids", slug: "baby-kids" },
  { name: "Toys & Games", slug: "toys-games" },
  { name: "Books", slug: "books" },
  { name: "Stationery & Office", slug: "stationery-office" },
  { name: "Art & Crafts", slug: "art-crafts" },
  { name: "Musical Instruments", slug: "musical-instruments" },
  { name: "Tools & Hardware", slug: "tools-hardware" },
  { name: "Automotive Parts", slug: "automotive-parts" },
  { name: "Car Accessories", slug: "car-accessories" },
  { name: "Motorcycle & Scooter", slug: "motorcycle-scooter" },
  { name: "Pet Supplies", slug: "pet-supplies" },
  { name: "Office Furniture", slug: "office-furniture" },
  { name: "Industrial & Professional", slug: "industrial-professional" },
  { name: "Traditional Moroccan Goods", slug: "traditional-moroccan-goods" },
  { name: "Handmade & Artisanal", slug: "handmade-artisanal" },
  { name: "Gifts & Occasions", slug: "gifts-occasions" },
];

/** True when the catalogue is valid (unique, well-formed slugs). */
export function validateStoreCategories(
  categories: StoreCategory[] = STORE_CATEGORIES,
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const c of categories) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug)) {
      errors.push(`Invalid slug: "${c.slug}"`);
    }
    if (seen.has(c.slug)) {
      errors.push(`Duplicate slug: "${c.slug}"`);
    }
    seen.add(c.slug);
    if (!c.name.trim()) {
      errors.push(`Empty name for slug "${c.slug}"`);
    }
  }
  return { ok: errors.length === 0, errors };
}
