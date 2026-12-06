// Workshop & trading services. Each entry generates /services/<slug> with its own SEO landing page.
export type Service = {
  slug: string;
  name: string;
  short: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  includes: string[];
  body: { heading: string; text: string }[];
  faqs: { q: string; a: string }[];
};

export const SERVICES: Service[] = [
  {
    slug: 'log-book-servicing',
    name: 'Log book servicing',
    short: 'Manufacturer-schedule servicing that keeps your new-car warranty intact.',
    metaTitle: 'Log Book Servicing Tarneit | Keep Your Warranty | Crown Auto',
    metaDescription:
      'Log book servicing in Tarneit to your manufacturer’s schedule. Genuine or OEM-equivalent parts, log book stamped, warranty kept. All makes. Call 0450 758 282.',
    intro:
      'Your car’s log book sets out exactly what needs to be checked and replaced at each interval. We follow that schedule to the letter, use genuine or OEM-equivalent parts, and stamp your log book, so your new-car warranty stays intact without the dealership price tag.',
    includes: [
      'Service to the manufacturer’s schedule for your km / months',
      'Genuine or OEM-equivalent oils, filters and parts',
      'Log book stamped and service record provided',
      'Brakes, tyres, lights, fluids and safety items checked',
      'Clear quote before any extra work is done',
      'All makes and models, petrol, diesel and hybrid',
    ],
    body: [
      {
        heading: 'Will servicing outside the dealer void my warranty?',
        text: 'No. Under Australian Consumer Law, you can have your new car serviced by any qualified mechanic without affecting your statutory warranty, as long as the service follows the manufacturer’s schedule and uses parts that meet the specification. That’s exactly what a log book service at Crown Auto Trading does.',
      },
      {
        heading: 'Why regular servicing matters',
        text: 'Skipping services is the fastest way to turn a small wear item into a big repair bill. Fresh oil protects the engine, and regular brake and suspension checks pick up problems early. A full service history also adds real value when you come to sell or trade in.',
      },
    ],
    faqs: [
      { q: 'How long does a log book service take?', a: 'Most services are completed the same day. We’ll give you a time when you book. Drop it off in the morning and pick it up in the afternoon.' },
      { q: 'Do you service hybrids?', a: 'Yes. We service petrol, diesel and hybrid vehicles across all major makes.' },
    ],
  },
  {
    slug: 'mechanical-repairs',
    name: 'Mechanical repairs',
    short: 'Diagnostics, brakes, suspension, cooling and electrical repairs.',
    metaTitle: 'Car Mechanic Tarneit | Repairs & Diagnostics | Crown Auto',
    metaDescription:
      'Local car mechanic in Tarneit for engine diagnostics, brakes, suspension, cooling and electrical repairs. Honest quotes before work starts. Call 0450 758 282.',
    intro:
      'Warning light on the dash? Strange noise under braking? Our workshop handles everyday mechanical repairs for drivers across Tarneit and Wyndham. We diagnose the problem properly, explain it in plain English, and quote before we touch a spanner.',
    includes: [
      'Engine diagnostics and check-engine lights',
      'Brake pads, rotors and fluid',
      'Suspension, steering and wheel-bearing repairs',
      'Cooling system, radiators and overheating',
      'Battery, starter, alternator and electrical faults',
      'Exhaust and general mechanical repairs',
    ],
    body: [
      {
        heading: 'Diagnose first, then quote',
        text: 'Guesswork costs you money. We scan and inspect to find the actual cause, then give you a clear quote with what’s urgent and what can wait, so you can decide on your budget.',
      },
      {
        heading: 'Close to home in Melbourne’s west',
        text: 'We’re on Corners Drive in Tarneit, a short drive from Truganina, Hoppers Crossing, Werribee, Point Cook and Wyndham Vale.',
      },
    ],
    faqs: [
      { q: 'Can I wait while you look at it?', a: 'For quick checks, yes. Call ahead and we’ll tell you how long it should take.' },
      { q: 'Do you give quotes before starting work?', a: 'Always. No work beyond what you approve.' },
    ],
  },
  {
    slug: 'roadworthy-certificates',
    name: 'Roadworthy certificates',
    short: 'RWC inspections for selling, re-registering or transferring a vehicle in Victoria.',
    metaTitle: 'Roadworthy Certificate Tarneit | RWC | Crown Auto Trading',
    metaDescription:
      'Need a roadworthy certificate in Tarneit? Book an RWC inspection for selling, re-registering or transferring your car in Victoria. Repairs available on site.',
    intro:
      'In Victoria you need a Certificate of Roadworthiness (RWC) to sell a registered vehicle, transfer registration, or re-register an unregistered vehicle. Book an inspection with us in Tarneit. If anything fails, we can usually fix it on site so you’re not running between workshops.',
    includes: [
      'RWC inspection to Victorian standards',
      'Clear list of any items that need attention',
      'Repairs quoted and carried out on site',
      'Re-inspection once repairs are done',
      'Passenger cars, SUVs, 4WDs and utes',
    ],
    body: [
      {
        heading: 'What a roadworthy covers',
        text: 'A roadworthy inspection checks that key safety items meet the standard: tyres, brakes, steering, suspension, lights, seats and seatbelts, windscreen and wipers, and the body for rust or damage. It’s a safety check, not a full mechanical health check. If you’re buying a car, book a pre-purchase inspection as well.',
      },
      {
        heading: 'How long is an RWC valid?',
        text: 'A Victorian roadworthy certificate is current for 30 days from the date it’s issued, so time your inspection close to when you plan to sell or register.',
      },
    ],
    faqs: [
      { q: 'What if my car fails?', a: 'You’ll get a list of the items to fix. We can quote and repair them on site, then complete the certificate.' },
      { q: 'How long does a roadworthy take?', a: 'The inspection usually takes about an hour. Call ahead to book a time.' },
    ],
  },
  {
    slug: 'pre-purchase-inspections',
    name: 'Pre-purchase inspections',
    short: 'An independent once-over before you buy a used car, anywhere.',
    metaTitle: 'Pre-Purchase Car Inspection Tarneit | Crown Auto',
    metaDescription:
      'Buying a used car? Get an independent pre-purchase inspection in Tarneit with a written report covering mechanical, body and safety items. Call 0450 758 282.',
    intro:
      'Buying privately or from another dealer? A pre-purchase inspection tells you what you’re really buying before money changes hands. We check the car mechanically, structurally and on the road, and give you a written summary you can use to negotiate, or to walk away.',
    includes: [
      'Engine, gearbox, cooling and fluids check',
      'Brakes, suspension, steering and tyres',
      'Body, rust, panel gaps and signs of prior repair',
      'Electrical systems and warning lights',
      'Road test',
      'Written summary of findings',
    ],
    body: [
      {
        heading: 'Do a PPSR check too',
        text: 'Before buying any used car in Australia, run a PPSR search on the VIN. It costs a few dollars on the official PPSR website and shows whether money is owed on the car, or whether it has been recorded as stolen or written off.',
      },
    ],
    faqs: [
      { q: 'Can you inspect a car I’m buying from someone else?', a: 'Yes. Bring it to our Tarneit workshop, or call us to talk through options.' },
    ],
  },
  {
    slug: 'trade-ins',
    name: 'Trade-ins',
    short: 'Trade your current car against one of ours in a single visit.',
    metaTitle: 'Car Trade-In Tarneit | Upgrade Your Car | Crown Auto',
    metaDescription:
      'Trade in your car at Crown Auto Trading in Tarneit. Fair appraisal, paperwork handled, drive away in your next car the same visit. Call 0450 758 282.',
    intro:
      'Trading in is the simplest way to upgrade. Bring your current car when you come to look at ours. We’ll appraise it on the spot, take it off the price of your next car and handle the paperwork, so there are no private-sale tyre kickers.',
    includes: [
      'On-the-spot appraisal',
      'Value deducted from your next car’s price',
      'Finance payout handled if money is still owed',
      'All makes and conditions considered',
      'Transfer paperwork done for you',
    ],
    body: [
      {
        heading: 'Getting the best trade-in value',
        text: 'Bring your service books and spare keys, clear out personal items, and give it a wash. Cars with a documented history and no surprises are always worth more.',
      },
    ],
    faqs: [
      { q: 'I still owe money on my car. Can I trade it in?', a: 'Usually, yes. We check the payout figure with your lender and settle it as part of the deal.' },
    ],
  },
];

export function getService(slug: string): Service | undefined {
  return SERVICES.find((s) => s.slug === slug);
}
