// ─────────────────────────────────────────────────────────────
//  SHOP DETAILS — yahan apni dukaan ki details daalo.
//  Ye sab customer ko website pe dikhega.
// ─────────────────────────────────────────────────────────────
export const SHOP = {
  name: 'Goyal Garments',
  tagline: 'Clothing for the whole family',

  // Phone number jo website pe dikhega aur "Call" button pe lagega
  phone: '+91 99999 99999',

  // WhatsApp number: country code + number, bina "+" aur spaces ke (e.g. 919876543210)
  whatsapp: '919999999999',

  address: 'Main Market, Your City',
  // Google Maps pe dukaan ka link (optional) — Maps kholo → Share → Copy link
  mapsUrl: '',
  hours: 'Open daily · 10:00 AM – 9:00 PM',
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

// Itne din tak naye item pe "New" badge dikhega
export const NEW_BADGE_DAYS = 10
