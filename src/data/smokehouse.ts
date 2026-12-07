export const SMOKEHOUSE = {
  name: 'Euro Smokehouse',
  domain: 'eurosmokehouse.com.au',
  previewUrl: 'https://eurosmokehouse.digitalworldau.com/',
  city: 'Melbourne, VIC',
  email: 'trade@eurosmokehouse.com.au',
  sisterSiteUrl: 'https://cevapi.digitalworldau.com/',
  sisterSiteName: 'The Ćevapi Project',
} as const;

export const SMOKEHOUSE_PRODUCTS = [
  {
    num: '01',
    name: 'Suho Meso',
    spec: 'Dry-cured prime beef, cold-smoked slowly over seasoned European beechwood.',
    tag: 'COLD SMOKE · BEEF',
  },
  {
    num: '02',
    name: 'Smoked Pork Ribs',
    spec: 'Hand-rubbed, brine-cured racks finished over clean hardwood embers.',
    tag: 'HARDWOOD · RIBS',
  },
  {
    num: '03',
    name: 'Traditional Smoked Sausages',
    spec: 'Natural casing smallgoods — coarse cut, balanced spice, zero shortcuts.',
    tag: 'NATURAL CASING',
  },
  {
    num: '04',
    name: 'Smoked Neck & Bacon',
    spec: 'Slow-cured European-style cuts hung in small batches for deep mahogany bark.',
    tag: 'SMALL BATCH',
  },
  {
    num: '05',
    name: 'Custom Trade Smoking',
    spec: 'Dedicated chamber runs for Melbourne restaurants, delis, and hospitality groups.',
    tag: 'WHOLESALE · B2B',
  },
] as const;
