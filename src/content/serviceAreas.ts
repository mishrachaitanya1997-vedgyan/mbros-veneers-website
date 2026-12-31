// Places the Nagpur showroom serves. Used in the business structured data, the
// out-of-town page and each veneer page, so the lists stay the same everywhere.

export const NAGPUR_AREAS = [
  'Lakadganj', 'Itwari', 'Wardhaman Nagar', 'Sitabuldi', 'Dharampeth', 'Ramdaspeth', 'Civil Lines', 'Sadar',
  'Manish Nagar', 'Besa', 'Wardha Road', 'Trimurti Nagar', 'Pratap Nagar', 'Nandanvan', 'Hudkeshwar', 'Koradi Road',
];

/** Towns in Nagpur district. */
export const NAGPUR_DISTRICT_TOWNS = [
  'Kamptee', 'Hingna', 'Butibori', 'Umred', 'Katol', 'Saoner', 'Ramtek', 'Kalmeshwar', 'Narkhed', 'Mouda',
];

export const NEARBY_DISTRICTS: { name: string; state: string; route: string }[] = [
  { name: 'Wardha', state: 'Maharashtra', route: 'Wardha Road, through Butibori' },
  { name: 'Bhandara', state: 'Maharashtra', route: 'Bhandara Road, which enters Nagpur on our side of the city' },
  { name: 'Gondia', state: 'Maharashtra', route: 'Through Bhandara, then Bhandara Road' },
  { name: 'Chandrapur', state: 'Maharashtra', route: 'Through Warora and Butibori' },
  { name: 'Gadchiroli', state: 'Maharashtra', route: 'Through Nagbhid and Umred' },
  { name: 'Yavatmal', state: 'Maharashtra', route: 'Through Wardha and Butibori' },
  { name: 'Amravati', state: 'Maharashtra', route: 'Amravati Road, through Kondhali' },
  { name: 'Akola', state: 'Maharashtra', route: 'Through Amravati' },
  { name: 'Chhindwara', state: 'Madhya Pradesh', route: 'Through Saoner' },
  { name: 'Betul', state: 'Madhya Pradesh', route: 'Through Multai, Pandhurna and Saoner' },
  { name: 'Seoni', state: 'Madhya Pradesh', route: 'Jabalpur Road, through Mansar and Kamptee' },
  { name: 'Balaghat', state: 'Madhya Pradesh', route: 'Through Gondia or Tumsar and Bhandara' },
];

export const DISTRICT_NAMES = NEARBY_DISTRICTS.map((d) => d.name);
