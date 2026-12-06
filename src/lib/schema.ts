// JSON-LD builders (schema.org). Rendered with <JsonLd> in pages.
import { SITE } from './site';
import { formatKm, vehicleSlug, vehicleTitle, type Vehicle } from './vehicles';

export const BUSINESS_ID = `${SITE.url}/#business`;

export function businessSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': ['AutoDealer', 'AutoRepair'],
    '@id': BUSINESS_ID,
    name: SITE.name,
    url: SITE.url,
    logo: `${SITE.url}/icon-512.png`,
    image: `${SITE.url}/og.jpg`,
    telephone: SITE.phoneE164,
    email: SITE.email,
    priceRange: '$$',
    address: {
      '@type': 'PostalAddress',
      streetAddress: SITE.address.street,
      addressLocality: SITE.address.suburb,
      addressRegion: SITE.address.state,
      postalCode: SITE.address.postcode,
      addressCountry: SITE.address.country,
    },
    hasMap: SITE.mapsUrl,
    areaServed: SITE.serviceAreas.map((name) => ({ '@type': 'Place', name: `${name}, VIC` })),
    openingHoursSpecification: SITE.hours
      .filter((h) => h.days.length)
      .map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
    ...(SITE.social.facebook || SITE.social.instagram
      ? { sameAs: [SITE.social.facebook, SITE.social.instagram].filter(Boolean) }
      : {}),
  };
}

export function breadcrumbSchema(items: { name: string; href: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: new URL(it.href, SITE.url).toString(),
    })),
  };
}

export function faqSchema(faqs: { q: string; a: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}

const AVAILABILITY: Record<Vehicle['status'], string> = {
  Available: 'https://schema.org/InStock',
  Reserved: 'https://schema.org/LimitedAvailability',
  Sold: 'https://schema.org/SoldOut',
  Draft: 'https://schema.org/OutOfStock',
};

export function carSchema(v: Vehicle, imageUrls: string[]) {
  const url = `${SITE.url}/inventory/${vehicleSlug(v)}`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Car',
    '@id': `${url}#car`,
    name: vehicleTitle(v),
    url,
    brand: { '@type': 'Brand', name: v.make },
    model: v.model,
    vehicleModelDate: String(v.year),
    bodyType: v.bodyType,
    fuelType: v.fuelType,
    vehicleTransmission: v.transmission,
    ...(v.colour ? { color: v.colour } : {}),
    ...(v.engine ? { vehicleEngine: { '@type': 'EngineSpecification', name: v.engine } } : {}),
    ...(v.vin ? { vehicleIdentificationNumber: v.vin } : {}),
    seatingCapacity: v.seats,
    itemCondition: 'https://schema.org/UsedCondition',
    mileageFromOdometer: { '@type': 'QuantitativeValue', value: v.odometer, unitCode: 'KMT' },
    description: v.description || `${vehicleTitle(v)}, ${formatKm(v.odometer)}, ${v.transmission.toLowerCase()} ${v.fuelType.toLowerCase()}. For sale at ${SITE.name}, Tarneit VIC.`,
    ...(imageUrls.length ? { image: imageUrls } : {}),
    offers: {
      '@type': 'Offer',
      price: v.price,
      priceCurrency: 'AUD',
      availability: AVAILABILITY[v.status],
      url,
      seller: { '@id': BUSINESS_ID },
      areaServed: { '@type': 'State', name: 'Victoria' },
    },
  };
}
