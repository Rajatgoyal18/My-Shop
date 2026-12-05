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

export const CATEGORIES = [
  { id: 'men', label: 'Men' },
  { id: 'women', label: 'Women' },
  { id: 'kids', label: 'Kids' },
]

export const SIZE_PRESETS = {
  adult: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', 'Free Size'],
  kids: ['0-1Y', '1-2Y', '2-3Y', '3-4Y', '4-5Y', '5-6Y', '6-8Y', '8-10Y', '10-12Y', '12-14Y'],
}

// How many days a newly added item shows the "New" badge
export const NEW_BADGE_DAYS = 10
