export const SMOKEHOUSE = {
  name: 'Euro Smokehouse',
  domain: 'eurosmokehouse.com.au',
  previewUrl: 'https://eurosmokehouse.digitalworldau.com/',
  tagline:
    'Artisan techniques. Traditional, generational knowledge…finest cuts for your home or business.',
  city: 'Melbourne, VIC',
  email: 'trade@eurosmokehouse.com.au',
} as const;

export const SMOKEHOUSE_PRODUCTS = [
  {
    num: '01',
    name: 'Suho Meso',
    spec: 'Dry-cured prime beef, cold-smoked slowly over seasoned European beechwood.',
  },
  {
    num: '02',
    name: 'Smoked Pork Ribs',
    spec: 'Hand-rubbed, brine-cured pork racks finished over clean hardwood embers.',
  },
  {
    num: '03',
    name: 'Traditional Smoked Sausages',
    spec: 'Natural casing European smallgoods — coarse cut, balanced spice, slow woodfire smoke.',
  },
  {
    num: '04',
    name: 'Smoked Neck & Bacon',
    spec: 'Generational dry-cure pork neck and streaky bacon hung for deep mahogany bark.',
  },
  {
    num: '05',
    name: 'Custom Trade & Home Cuts',
    spec: 'Small-batch wholesale runs for Melbourne venues, butcheries, delis, and home tables.',
  },
] as const;
