// Single source of truth for business details (NAP must match the Google Business Profile exactly).
export const SITE = {
  name: 'Crown Auto Trading',
  legalName: 'Crown Auto Trading',
  url: 'https://crownautotrading.com.au',
  tagline: 'Quality used cars & workshop in Tarneit',
  phone: '0450 758 282',
  phoneHref: 'tel:+61450758282',
  smsHref: 'sms:+61450758282',
  phoneE164: '+61450758282',
  email: 'info@crownautotrading.com.au',
  address: {
    street: '37 Corners Drive',
    suburb: 'Tarneit',
    state: 'VIC',
    postcode: '3029',
    country: 'AU',
  },
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Crown+Auto+Trading+37+Corners+Drive+Tarneit+VIC+3029',
  hours: [
    { label: 'Monday – Friday', days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '18:00', display: '9am – 6pm' },
    { label: 'Saturday', days: ['Saturday'], opens: '09:00', closes: '17:00', display: '9am – 5pm' },
    { label: 'Sunday', days: [], opens: '', closes: '', display: 'By appointment' },
  ],
  // TODO(owner): fill these in — they are hidden on the site until set.
  /** Licensed Motor Car Trader number. Victorian law requires it on dealer advertising. */
  lmct: '',
  /** ABN, shown in the footer when set. */
  abn: '',
  /** Link to the Google Business Profile reviews page. */
  googleReviewsUrl: '',
  social: {
    facebook: '',
    instagram: '',
  },
  serviceAreas: [
    'Tarneit',
    'Truganina',
    'Hoppers Crossing',
    'Werribee',
    'Point Cook',
    'Wyndham Vale',
    'Manor Lakes',
    'Williams Landing',
    'Laverton',
    'Derrimut',
  ],
} as const;

export const fullAddress = `${SITE.address.street}, ${SITE.address.suburb} ${SITE.address.state} ${SITE.address.postcode}`;

export const NAV = [
  { href: '/inventory', label: 'Cars for sale' },
  { href: '/sell-your-car', label: 'Sell your car' },
  { href: '/services', label: 'Workshop' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
] as const;
