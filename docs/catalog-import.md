# Importing the real catalogue

The store ships empty of real products. This is how the owner's products get in,
and how the TEST dataset leaves at the same moment so the store is never empty.

## 1. Write the catalogue file

`catalog/products.json`:

```json
{
  "merchant": {
    "slug": "sallatix",
    "name": "Sallatix",
    "ownerEmail": "owner@example.com"
  },
  "categories": [
    { "slug": "electronique", "name": "Électronique" },
    { "slug": "maison", "name": "Maison et cuisine" }
  ],
  "products": [
    {
      "slug": "ecouteurs-sans-fil-pro",
      "name": "Écouteurs sans fil Pro",
      "description": "Écouteurs Bluetooth 5.3, réduction de bruit, 30 h d'autonomie.",
      "category": "electronique",
      "brand": "VoltEdge",
      "sku": "SAL-EC-001",
      "price": "349.00",
      "salePrice": "299.00",
      "stock": 12,
      "weightGrams": 240,
      "images": ["ecouteurs-1.jpg", "ecouteurs-2.jpg"],
      "variants": [
        { "name": "Noir", "sku": "SAL-EC-001-NOIR", "price": "349.00", "stock": 6 },
        { "name": "Blanc", "sku": "SAL-EC-001-BLANC", "price": "349.00", "stock": 6 }
      ]
    }
  ]
}
```

Rules the import enforces before writing anything:

- `slug` is the identity of a product: re-running the import updates that product
  instead of creating a duplicate.
- `price` and `salePrice` are decimal strings in MAD (`"349.00"`), never floats.
- `category` must be one of the declared `categories`.
- `description` is required: the product page has nowhere to get one from.
- `images` are either file names inside the images folder, or absolute `https`
  URLs.

## 2. Put the images somewhere

Local images need Cloudflare R2 configured (`R2_ACCOUNT_ID`,
`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_BASE_URL`): the script
uploads them and stores the public URL. Without R2, use `https` URLs in the
catalogue.

## 3. Run it

```bash
# report only, writes nothing
npx tsx scripts/import-products.ts --file catalog/products.json --images catalog/images --dry-run

# import, keep the TEST data
npm run catalog:import -- --file catalog/products.json --images catalog/images

# import and remove the TEST dataset in one step (the real launch)
npm run catalog:replace -- --file catalog/products.json --images catalog/images --production
```

On the live database, `--production` also requires
`CONFIRM_DELETE=delete-test-dataset` in the environment, and `catalog:replace`
refuses to delete the TEST data if the import left no purchasable product.

## What it writes

One merchant (found by `merchant.slug`, or by `ownerEmail`, or created with
`--create-merchant`, which saves a generated password to
`import-merchant-credentials.json`), the categories, the products as
`PUBLISHED` + `APPROVED` (this is the owner's own store, so there is no second
party to moderate), one image set per product, and stock per product or per
variant.
