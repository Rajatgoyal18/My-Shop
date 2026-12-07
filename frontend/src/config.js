// ─────────────────────────────────────────────────────────────
//  SHOP DETAILS — everything here is shown to customers on the website.
// ─────────────────────────────────────────────────────────────
export const SHOP = {
  name: 'Goyal Garments',
  tagline: 'Clothing for the whole family',

  // Shown on the site and used by every "Call" button
  phone: '+91 98154 26660',

  // WhatsApp number: country code + number, no "+" or spaces (e.g. 919876543210)
  whatsapp: '919815426660',

  address: 'Street No. 6, opp. Ice Factory, back side of Nirankari Bhawan, Nai Basti, Bathinda, Punjab 151001',
  // Google Maps link to the shop (optional)
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Goyal+Garments+Nai+Basti+Bathinda',
  hours: 'Mon–Sat 9 AM – 8:30 PM · Sun 9 AM – 6:30 PM',
}

// An item can belong to several categories. Ids must match the check in supabase/schema.sql.
export const CATEGORIES = [
  { id: 'men', label: 'Men' },
  { id: 'women', label: 'Women' },
  { id: 'kids', label: 'Kids' },
  { id: 'clearance', label: 'Clearance Zone' },
]

const range = (from, to, step) => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => String(from + i * step))

// Size choices in the admin form, grouped. Listed smallest → largest; the site
// shows an item's sizes in this same order.
export const SIZE_GROUPS = {
  adult: [
    { label: 'Standard', sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size'] },
    { label: '80 – 125', sizes: range(80, 125, 5) },
  ],
  kids: [
    { label: 'Standard', sizes: ['Zero', '1', '2', 'S', 'M', 'L', 'XL', '2XL'] },
    { label: '16 – 36', sizes: range(16, 36, 2) },
    { label: '35 – 80', sizes: range(35, 80, 5) },
  ],
}

// How many days a newly added item shows the "New" badge
export const NEW_BADGE_DAYS = 10
