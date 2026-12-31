// Copy for the search landing pages (/veneers/teak, /veneer-price-nagpur, ...)
// and the extra text on catalogue collection pages. Prices are never written
// here: they are calculated from live lots (catalog/pricing.ts).
import type { StockFilter } from '../catalog/pricing';
import { BOARD_GUIDES } from './boardGuides';
import { DISTRICT_NAMES, NAGPUR_AREAS, NAGPUR_DISTRICT_TOWNS, NEARBY_DISTRICTS } from './serviceAreas';

export type GuideSection = { heading: string; paragraphs?: string[]; bullets?: string[]; table?: { head: string[]; rows: string[][] } };
export type Faq = { question: string; answer: string };
export type Guide = {
  /** 'boards' pages cover plywood, laminate and panels, which are not in the online catalogue. */
  topic?: 'boards';
  /** Short name for links and breadcrumbs. */
  name: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  sections: GuideSection[];
  faqs: Faq[];
  stock?: StockFilter;
  stockHeading?: string;
  priceTable?: boolean;
  related: string[];
};

const SIZE_FAQ: Faq = {
  question: 'What sheet sizes can I get?',
  answer: 'The common sizes are 8x4 ft and 10x4 ft. Some species and designs can also be arranged in 12x4 ft. Check the size of the exact lot before you finalise panel heights.',
};
const WET_TEST =
  'Ask to see the sheet wiped with a slightly damp cloth. The wet colour is a quick guide to how the veneer will look after a clear polish.';

export const GUIDES: Record<string, Guide> = {
  '/veneer-price-nagpur': {
    name: 'Veneer price guide',
    title: 'Veneer Price in Nagpur: Per Sq Ft & 8x4 Sheet | M Bros',
    description: 'Current veneer sheet prices in Nagpur per sq ft, per 8x4 and per 10x4 sheet for teak, walnut, oak, dyed and engineered veneer at M Bros Veneers, Lakadganj.',
    h1: 'Veneer Price in Nagpur',
    intro: 'What a veneer sheet costs depends mostly on the species, the cut and the lot. This table is worked out from the priced lots in our own catalogue.',
    priceTable: true,
    sections: [
      {
        heading: 'What changes the price of a veneer sheet',
        bullets: [
          'Species: walnut and rare figured woods cost more than teak or oak.',
          'Grain: straight quarter cut, crown cut and burl from the same tree can be priced differently.',
          'Sheet size: 10x4 sheets have 25% more area than 8x4 sheets.',
          'Matching: consecutive sheets from one lot, needed for a large wall, may be limited.',
          'Surface work: fluting, embossing and marquetry add to the cost of a plain sheet.',
        ],
      },
      {
        heading: 'How to work out your budget',
        paragraphs: [
          'An 8x4 sheet covers 32 sq ft and a 10x4 sheet covers 40 sq ft. Measure the visible area, then add an allowance for cutting and grain matching. Your carpenter can tell you how much, because it depends on panel sizes and grain direction.',
          'The sheet is only one part of the job. Keep separate amounts for the base plywood or board, adhesive, carpentry, edge finishing and polish. Our catalogue prices are before GST, and transport is separate.',
        ],
      },
    ],
    faqs: [
      { question: 'How do I calculate the price of an 8x4 veneer sheet?', answer: 'Multiply the rate per sq ft by 32, because an 8x4 ft sheet is 32 sq ft. For a 10x4 ft sheet, multiply by 40.' },
      { question: 'Is veneer costlier than laminate?', answer: 'Usually, yes. Natural veneer costs more than ordinary laminate and also needs polishing after it is fixed. In return you get real wood grain that can be repolished.' },
      { question: 'Why do some veneers say price on request?', answer: 'Those lots do not have a published rate yet, or the price depends on size and quantity. Call the showroom with the lot name and we will confirm it.' },
      SIZE_FAQ,
    ],
    related: ['/veneers/teak', '/veneers/walnut', '/veneer-sheet-size-thickness', '/veneer-vs-laminate', '/plywood-nagpur'],
  },
  '/veneers/teak': {
    name: 'Teak veneer',
    title: 'Teak Veneer Sheets in Nagpur: Burmese & Golden | M Bros',
    description: 'See Burmese and golden teak veneer sheets in Nagpur. Compare crown and quarter cut grain, sizes and prices at M Bros Veneers, Lakadganj.',
    h1: 'Teak Veneer in Nagpur',
    intro: 'Teak is the familiar choice for Indian homes: warm golden brown, easy to match with solid teak frames, and comfortable in both traditional and modern rooms.',
    stock: 'teak',
    sections: [
      {
        heading: 'Crown cut or quarter cut?',
        paragraphs: [
          'Crown cut teak shows arches and flame-like shapes. It looks lively and suits main doors, headboards and single feature panels.',
          'Quarter cut teak shows straight, narrow lines. It is calmer and easier to match across wardrobes, long walls and office panelling.',
        ],
      },
      {
        heading: 'How to choose teak veneer',
        bullets: [
          'Compare full sheets, not a small sample. Colour and grain vary from lot to lot.',
          'Buy all the sheets for one room from the same lot, with a spare if you can.',
          'Bring a polished piece of your door frame or furniture if you want the colours to match.',
          WET_TEST,
        ],
      },
      { heading: 'Where teak veneer works well', bullets: ['Main and bedroom doors', 'Wardrobe shutters and beds', 'Pooja rooms and TV units', 'Wall panelling alongside solid teak mouldings'] },
    ],
    faqs: [
      { question: 'Is teak veneer real teak?', answer: 'Yes. Natural teak veneer is a thin slice of real teak bonded to a backing sheet. Engineered teak-look veneer is made differently, so ask which one you are being shown.' },
      { question: 'What is the difference between Burmese teak and golden teak veneer?', answer: 'They are trade names used for the source and colour of the teak. Names are not used the same way by every seller, so compare the actual sheets for colour, grain and straightness.' },
      { question: 'Does teak veneer change colour?', answer: 'Yes, gradually. Like most natural wood it mellows with light and age, and the polish also affects its tone.' },
      SIZE_FAQ,
    ],
    related: ['/veneer-for-doors', '/veneer-price-nagpur', '/veneers/oak', '/veneer-polish-guide'],
  },
  '/veneers/oak': {
    name: 'Oak veneer',
    title: 'Oak Veneer Sheets in Nagpur: White & Smoked | M Bros',
    description: 'White oak, smoked oak and textured oak veneer sheets in Nagpur. Compare open grain, crown and quarter cut at M Bros Veneers, Lakadganj.',
    h1: 'Oak Veneer in Nagpur',
    intro: 'Oak has a visible open grain that takes matt polish beautifully. Choose white oak for a light, modern room or smoked oak for deep brown tones.',
    stock: 'oak',
    sections: [
      {
        heading: 'White oak and smoked oak',
        paragraphs: [
          'White oak is pale beige to light brown. It suits bright, simple interiors and pairs well with white, grey and stone.',
          'Smoked or fumed oak is darkened by a reaction between ammonia and the natural tannin in the wood. The colour develops in the wood itself, so it looks deeper than a surface stain.',
        ],
      },
      {
        heading: 'Things to check',
        bullets: [
          'Decide between crown cut, with arches, and quarter cut, with straight lines.',
          'Choose an open-grain matt finish if you want to feel the texture of the wood.',
          'Compare smoked oak sheets side by side, because the depth of colour varies.',
          WET_TEST,
        ],
      },
    ],
    faqs: [
      { question: 'Are smoked oak and fumed oak the same?', answer: 'In the veneer trade the two names are generally used for the same thing: oak darkened with ammonia fumes.' },
      { question: 'Is oak veneer good for wardrobes?', answer: 'Yes. Quarter cut oak is especially useful for wardrobes because its straight grain is easier to line up across several shutters.' },
      SIZE_FAQ,
    ],
    related: ['/veneers/fumed-veneer', '/veneers/teak', '/veneer-price-nagpur', '/veneer-polish-guide'],
  },
  '/veneers/walnut': {
    name: 'Walnut veneer',
    title: 'American Walnut Veneer Sheets in Nagpur | M Bros Veneers',
    description: 'See American walnut veneer sheets in Nagpur, with prices and grain options for panelling, doors and furniture at M Bros Veneers, Lakadganj.',
    h1: 'Walnut Veneer in Nagpur',
    intro: 'American walnut brings rich chocolate brown and flowing grain. It is a premium choice for the wall or piece of furniture everyone notices first.',
    stock: 'walnut',
    sections: [
      { heading: 'Where walnut looks best', bullets: ['Living room and lobby feature walls', 'Cabin and boardroom panelling', 'Headboards, bar units and dining tables', 'Main doors with brass or black hardware'] },
      {
        heading: 'Choosing walnut sheets',
        bullets: [
          'Look for the balance of dark heartwood and paler sapwood that you like. Both are natural.',
          'Ask for sheets from one lot if the wall needs a continuous pattern.',
          'If walnut everywhere is over budget, use it on one feature wall with a plainer veneer around it.',
          WET_TEST,
        ],
      },
    ],
    faqs: [
      { question: 'Does walnut veneer fade?', answer: 'Natural walnut tends to become lighter with long exposure to light. Avoid harsh direct sun, and ask your polisher about a finish with UV protection.' },
      { question: 'Is there a less expensive walnut look?', answer: 'Engineered walnut-look veneer is an alternative with a more regular grain. Compare the two side by side before deciding.' },
      SIZE_FAQ,
    ],
    related: ['/mikasa-veneer-nagpur', '/veneers/burl', '/veneers/recon-veneer', '/veneer-price-nagpur', '/veneers/oak'],
  },
  '/veneers/burl': {
    name: 'Burl veneer',
    title: 'Burl Veneer Sheets in Nagpur: Natural & Engineered | M Bros',
    description: 'Explore burl veneer in Nagpur for feature walls, table tops and doors. Compare burl patterns in person at M Bros Veneers, Lakadganj.',
    h1: 'Burl Veneer in Nagpur',
    intro: 'Burl has swirls, knots and clouds in place of straight grain. A small area makes a strong statement, so it is best used where people can see it up close.',
    stock: 'burl',
    sections: [
      {
        heading: 'Natural or engineered burl?',
        paragraphs: [
          'Natural burl comes from unusual growths on a tree. Pieces are small and irregular, so they are often joined and mirrored to make a full sheet. No two sheets are the same.',
          'Engineered burl recreates the pattern in a controlled way. It is easier to repeat across a big wall or several identical units.',
        ],
      },
      { heading: 'Good places for burl', bullets: ['Table tops and bar fronts', 'Reception desks and lift lobbies', 'Headboard centre panels', 'Inserts on main doors'] },
      { heading: 'Before you order', bullets: ['View the complete sheet and mark which way up it should go.', 'Decide where mirrored joints will fall on your wall or door.', WET_TEST] },
    ],
    faqs: [
      { question: 'Why is natural burl veneer expensive?', answer: 'Burl growths are uncommon and give small, irregular pieces. Matching them into a full sheet takes extra care.' },
      { question: 'Can I use burl on a whole wall?', answer: 'You can, but many designers use it as a centre panel and keep the surrounding veneer plain.' },
      SIZE_FAQ,
    ],
    related: ['/veneers/walnut', '/veneers/recon-veneer', '/veneers/marquetry-veneer', '/veneer-price-nagpur'],
  },
  '/veneers/sucupira': {
    name: 'Sucupira veneer',
    title: 'Sucupira Veneer in Nagpur: Natural & Dyed Grey | M Bros',
    description: 'See natural and dyed grey sucupira veneer sheets in Nagpur. Compare the grain, colour and sizes of current lots at M Bros Veneers, Lakadganj.',
    h1: 'Sucupira Veneer in Nagpur',
    intro: 'Sucupira is a South American hardwood with fine, broken streaks running through a deep brown base. It gives a wall texture and movement without a loud pattern.',
    stock: 'sucupira',
    sections: [
      {
        heading: 'Natural or dyed sucupira?',
        paragraphs: [
          'Natural sucupira is warm, dark brown with lighter streaks. It suits formal living rooms, cabins and main doors.',
          'Dyed grey sucupira keeps the same streaked grain in a cooler shade. It works well with grey tiles, stone and black metal, where a brown wood can look out of place.',
        ],
      },
      { heading: 'Where sucupira works well', bullets: ['TV and headboard walls', 'Office cabins and reception panelling', 'Wardrobe shutters, with the grain running vertically', 'Doors with black or brushed metal handles'] },
      {
        heading: 'Before you choose',
        bullets: [
          'Step back 8 to 10 feet from the full sheet. The fine streaks blend into one tone at a distance.',
          'Take all the sheets for a wall from one lot, mainly for dyed grey, because shades can differ between batches.',
          'Ask your polisher for a matt sample. Gloss can make the open grain look uneven.',
          WET_TEST,
        ],
      },
    ],
    faqs: [
      { question: 'Is dyed sucupira real wood?', answer: 'Yes. It is real sucupira veneer coloured with dye, so the natural grain stays visible.' },
      { question: 'What does crown cut mean?', answer: 'Crown cut veneer is sliced so that the grain shows arches or flame shapes. Quarter cut shows straighter lines.' },
      SIZE_FAQ,
    ],
    related: ['/veneers/dyed-veneer', '/veneers/natural-veneer', '/veneer-for-wardrobes', '/veneer-price-nagpur'],
  },
  '/mikasa-veneer-nagpur': {
    name: 'Mikasa veneers in Nagpur',
    title: 'Mikasa (Decowood) Veneers in Nagpur | M Bros Veneers & Ply',
    description: 'Looking for Mikasa Decowood veneers in Nagpur? See teak, American walnut, white oak, smoked oak and dyed sheets at M Bros Veneers & Ply, Lakadganj.',
    h1: 'Mikasa Veneers in Nagpur',
    intro: 'We stock Mikasa veneers from Greenlam, which many carpenters and designers still call Decowood. Below are the Mikasa lots now in our catalogue.',
    stock: 'mikasa',
    stockHeading: 'Mikasa veneer lots at our showroom',
    sections: [
      {
        heading: 'Choosing from the Mikasa range',
        bullets: [
          'Teak: warm and familiar, for doors, wardrobes and pooja rooms',
          'American walnut: rich brown, for feature walls, cabins and headboards',
          'White oak: pale and open grained, for light modern homes',
          'Smoked oak: deep brown, for a darker, formal look',
          'Dyed veneer: real grain in shades that match grey or beige interiors',
        ],
      },
      {
        heading: 'Bring the catalogue name, then see the lot',
        paragraphs: [
          'A catalogue photo shows the character of a design. The sheets we have come from one particular lot, and natural wood changes from lot to lot. Bring the name or code you like, and we will show you the closest sheets in stock.',
          'If your design is not here, call us with its name and the number of sheets. We will tell you if we can arrange it and how long it may take.',
        ],
      },
      {
        heading: 'Check before you pay',
        bullets: [
          'The brand, design name and lot number on your quotation',
          'The sheet size: 8x4 or 10x4',
          'That all sheets for one room come from the same lot',
          WET_TEST,
        ],
      },
    ],
    faqs: [
      { question: 'Are Mikasa and Decowood veneers the same?', answer: 'Decowood is the older name of the Greenlam veneer brand that is now sold as Mikasa. Many people use both names together.' },
      { question: 'What is the price of Mikasa veneer?', answer: 'It depends on the species, cut and lot. Lots with a published rate show it on this page, before GST. Call us for the others.' },
      { question: 'Do you keep the complete Mikasa catalogue?', answer: 'No showroom holds every design in stock all the time. This page shows our current published lots, and we can check on other designs for you.' },
      SIZE_FAQ,
    ],
    related: ['/alpi-veneer-nagpur', '/veneers/walnut', '/veneers/teak', '/veneers/oak', '/veneer-price-nagpur'],
  },
  // Owner confirmed Alpi stock on 29 Dec 2026 but not which lots, so none are listed here.
  '/alpi-veneer-nagpur': {
    name: 'Alpi veneers in Nagpur',
    title: 'Alpi Veneers in Nagpur | M Bros Veneers & Ply, Lakadganj',
    description: 'Looking for Alpi veneer in Nagpur? Learn how this Italian engineered wood veneer differs from natural veneer, and ask M Bros Veneers what is in stock.',
    h1: 'Alpi Veneers in Nagpur',
    intro: 'Alpi is an Italian maker of engineered wood veneer. We keep selected Alpi designs at our Lakadganj showroom. Stock changes, so call us with the design you want before you visit.',
    sections: [
      {
        heading: 'What makes Alpi veneer different',
        paragraphs: [
          'Natural veneer is sliced straight from a log. Alpi veneer is also real wood, but thin layers are dyed, pressed into a block and sliced again. This gives a planned colour and pattern that repeats from sheet to sheet.',
          'The company was founded in Italy in 1919 and introduced its composite veneer, Alpilignum, in 1961. Its range runs from quiet wood grains to patterns created with well-known designers.',
        ],
      },
      {
        heading: 'Alpi or natural veneer?',
        table: {
          head: ['', 'Alpi engineered veneer', 'Natural veneer'],
          rows: [
            ['Grain', 'Planned and consistent', 'Different in every sheet'],
            ['Matching', 'Easier across many panels', 'Needs sheets from the same lot'],
            ['Designs', 'Wood grains, greys and graphic patterns', 'What the tree gives you'],
            ['Best for', 'Offices, hotels, long wardrobes and repeated doors', 'One-of-a-kind walls, doors and furniture'],
          ],
        },
      },
      {
        heading: 'How to ask for a design',
        bullets: [
          'Note the design name and code from the Alpi catalogue. Codes look like 10.65 or 18.62.',
          'Tell us the number of sheets and the size you need.',
          'Ask us to confirm that the sheet offered is Alpi, and have the brand and code written on your quotation.',
          'Approve a polished sample. Even a clear polish changes the shade.',
        ],
      },
      {
        heading: 'If your design is not in stock',
        paragraphs: ['Ask us whether it can be arranged, how long it may take and the smallest quantity you can order. We can also show you other engineered veneers with a similar look, so you can compare the design and price.'],
      },
    ],
    faqs: [
      { question: 'Is Alpi veneer real wood?', answer: 'Yes. It is made from real wood layers that are dyed, pressed and sliced again. The pattern is designed, but the material is wood.' },
      { question: 'What is the price of Alpi veneer in Nagpur?', answer: 'It depends on the design, sheet size and quantity. Call us with the Alpi code, and we will give you a current rate.' },
      { question: 'Are all engineered veneers made by Alpi?', answer: 'No. Engineered or recon veneer is a type of product made by several companies. Alpi is one brand, so check the brand name if it matters to you.' },
      { question: 'Does Alpi veneer need polish?', answer: 'Unfinished sheets do. Some products come already finished, so check which one you are buying.' },
    ],
    related: ['/veneers/recon-veneer', '/mikasa-veneer-nagpur', '/veneer-for-wardrobes', '/veneer-polish-guide'],
  },
  '/veneer-vs-laminate': {
    name: 'Veneer vs laminate',
    title: 'Veneer vs Laminate vs Sunmica: Which to Choose? | M Bros',
    description: 'Veneer or laminate (sunmica)? Compare look, cost, water resistance, scratches and repair, room by room, with advice from a Nagpur veneer showroom.',
    h1: 'Veneer vs Laminate (Sunmica)',
    intro: 'Choose veneer where you want real wood and can look after it. Choose laminate where the surface gets water, heat and rough daily use. Many good homes use both.',
    sections: [
      {
        heading: 'Quick comparison',
        table: {
          head: ['', 'Veneer', 'Laminate (sunmica)'],
          rows: [
            ['Surface', 'A thin slice of real wood', 'Printed decorative paper with resin layers'],
            ['Look', 'Natural, and different in every sheet', 'Uniform and repeatable, in many colours'],
            ['Finishing', 'Needs polish after fixing', 'Ready once pasted'],
            ['Water', 'Needs protection; avoid standing water', 'Surface handles spills better; protect the edges'],
            ['Scratches', 'Can mark, but can often be repolished', 'Resists wear, but deep damage is hard to repair'],
            ['Cost', 'Usually higher, plus polish', 'Usually lower'],
          ],
        },
      },
      {
        heading: 'Our suggestion, room by room',
        bullets: [
          'Living room walls and TV unit: veneer',
          'Main door and bedroom doors: veneer',
          'Master wardrobe: veneer, or laminate if the budget is tight',
          'Children’s room: laminate',
          'Kitchen shutters: laminate near water and heat, with veneer accents away from them',
          'Bathroom and utility: laminate or another water-resistant surface',
        ],
      },
      { heading: 'What is sunmica?', paragraphs: ['Sunmica is a brand name that many people in India use for any decorative laminate. "Mica" is used the same way. So veneer vs mica, veneer vs sunmica and veneer vs laminate are normally the same question.'] },
    ],
    faqs: [
      { question: 'Is veneer waterproof?', answer: 'No. A good polish protects veneer from light spills and moisture in the air, but standing water and damp walls can still damage it.' },
      { question: 'Is veneer real wood?', answer: 'Yes, the surface is real wood. It is a thin layer bonded to a backing such as plywood.' },
      { question: 'Which lasts longer, veneer or laminate?', answer: 'Both can last for many years in the right place. Laminate handles rough use better, while veneer can be sanded lightly and repolished by a skilled polisher.' },
      { question: 'Can I mix veneer and laminate in one room?', answer: 'Yes. A common approach is veneer on the surfaces you see most and a plain laminate on the sides and insides.' },
    ],
    related: ['/laminates-nagpur', '/veneer-vs-plywood', '/veneer-price-nagpur', '/veneer-polish-guide', '/veneers/teak'],
  },
  '/veneer-for-doors': {
    name: 'Veneer for doors',
    title: 'Veneer for Main Doors & Bedroom Doors in Nagpur | M Bros',
    description: 'How to choose veneer for a main door or bedroom door: best woods, grain direction, sheet size and polish. See full sheets at our Nagpur showroom.',
    h1: 'Veneer for Doors',
    intro: 'A door is the one surface people see and touch every day. Pick the veneer from a full sheet, plan the grain, and protect the edges properly.',
    sections: [
      {
        heading: 'Which veneer suits which door',
        bullets: [
          'Traditional main door: crown cut teak, matched to a teak frame',
          'Modern main door: walnut, smoked oak or a fluted panel',
          'Bedroom doors: quarter cut teak or oak, which is easy to repeat',
          'Several matching doors: engineered veneer, because its grain stays consistent',
          'Statement door: burl or marquetry as an insert',
        ],
      },
      {
        heading: 'Plan before cutting',
        bullets: [
          'Measure the door height first. A taller door may need a 10x4 sheet to avoid a joint.',
          'Run the grain vertically unless your design needs something else.',
          'For double doors, take neighbouring sheets so the pattern can be mirrored.',
          'Cover all exposed edges with matching lipping or edge band and polish them too.',
        ],
      },
      { heading: 'If the door faces sun or rain', paragraphs: ['Decorative veneer is mainly an interior surface. An outside door needs a deep porch or other shelter, an exterior-grade base and a suitable exterior polish. If it gets direct rain, ask us about other materials.'] },
    ],
    faqs: [
      { question: 'Which veneer is best for a main door?', answer: 'Teak is the safest traditional choice because it matches common door frames. Walnut and smoked oak are popular for a darker, modern look.' },
      { question: 'Can veneer be fixed on an old flush door?', answer: 'Often, yes, if the door is flat, dry and sound. Your carpenter should check the extra thickness at the hinges, lock and frame.' },
      { question: 'Which polish should I use on a veneered door?', answer: 'PU is widely chosen for doors because it is durable. Always approve a sample on an offcut of your own veneer.' },
    ],
    related: ['/veneers/teak', '/veneers/walnut', '/veneer-for-wardrobes', '/veneer-polish-guide', '/veneers/solidwood-fluted-veneer'],
  },
  '/veneer-polish-guide': {
    name: 'Veneer polish guide',
    title: 'Veneer Polish Guide: PU, Melamine, Matt or Gloss | M Bros',
    description: 'Veneer polish types explained: PU, melamine and lacquer, matt or gloss, open or closed grain, the polishing process and how to care for the finish.',
    h1: 'Veneer Polish Guide',
    intro: 'Most veneer sheets are sold unpolished. The polish protects the wood and changes its colour, so approve it on your own veneer before the full job starts.',
    sections: [
      {
        heading: 'Common polish types',
        table: {
          head: ['Polish', 'Good for', 'Keep in mind'],
          rows: [
            ['PU (polyurethane)', 'Doors, furniture and panels with regular use', 'Durable; needs a skilled sprayer and a dust-free area'],
            ['Melamine', 'Interior furniture on a moderate budget', 'Dries quickly; generally less tough than PU'],
            ['NC lacquer', 'Light-use interior surfaces', 'Easy to touch up; gives less protection'],
          ],
        },
      },
      {
        heading: 'Matt or gloss, open or closed grain',
        paragraphs: [
          'Matt and satin finishes look natural and hide fingerprints better. High gloss gives depth but shows dust, scratches and any unevenness.',
          'An open-grain finish lets you feel the wood texture and suits oak well. A closed-grain finish fills the pores for a smooth, formal surface and takes more work.',
        ],
      },
      {
        heading: 'The usual process',
        bullets: [
          'Check the fixed surface for glue marks, gaps and damage.',
          'Sand lightly along the grain. The wood layer is thin, so heavy sanding can cut through it.',
          'Remove all dust, then add stain if the design needs one.',
          'Apply sealer, sand gently, and repeat as needed.',
          'Apply the top coat and let it cure fully before use.',
        ],
      },
      { heading: 'See the polished look first', paragraphs: ['An unpolished sheet looks paler and flatter than the finished job. Ask to see it wiped with a slightly damp cloth, then have your polisher finish an offcut and approve that sample before work begins.'] },
    ],
    faqs: [
      { question: 'Which polish is best for veneer?', answer: 'PU is a common choice where durability matters. Melamine can suit lower-use interior furniture. The skill of the polisher matters as much as the product.' },
      { question: 'Will polish change the colour of my veneer?', answer: 'Yes. Even a clear polish normally makes the wood look deeper and warmer. Test it on an offcut from the same lot.' },
      { question: 'How do I clean polished veneer?', answer: 'Dust it with a soft dry cloth. Use a slightly damp cloth for marks and dry it at once. Avoid abrasive pads and harsh chemicals.' },
    ],
    related: ['/veneer-vs-laminate', '/veneer-for-doors', '/veneers/oak', '/catalogue'],
  },
  '/visit-from-outside-nagpur': {
    name: 'Visiting from outside Nagpur',
    title: 'Veneer & Plywood for Wardha, Amravati, Chandrapur | M Bros',
    description: 'Buying veneer or plywood from Wardha, Amravati, Chandrapur, Yavatmal, Bhandara, Gondia, Chhindwara, Betul or Seoni? Plan your visit to our Nagpur showroom.',
    h1: 'Veneer and Plywood for Vidarbha and Nearby Districts',
    intro: 'M Bros Veneers & Ply is in Lakadganj, Nagpur. Customers from other towns and districts are welcome, and a little planning lets you see the right sheets and finish your selection in one trip.',
    sections: [
      {
        heading: 'Which way to come, by district',
        table: { head: ['District', 'State', 'Usual way into Nagpur'], rows: NEARBY_DISTRICTS.map((d) => [d.name, d.state, d.route]) },
      },
      {
        heading: 'Nagpur city and district',
        paragraphs: [
          `Within the city we serve ${NAGPUR_AREAS.join(', ')} and other areas.`,
          `In Nagpur district, customers can reach us easily from ${NAGPUR_DISTRICT_TOWNS.join(', ')}.`,
        ],
      },
      {
        heading: 'Before you travel',
        bullets: [
          'Browse the online catalogue and note the lot names you like.',
          'Call us a day before with your list, so we can check stock and keep sheets ready to view.',
          'Send your approximate sizes, or ask your carpenter for the number of 8x4 or 10x4 sheets.',
        ],
      },
      {
        heading: 'What to bring',
        bullets: [
          'Wall, door and furniture sizes, with ceiling height',
          'Photos of the room in daylight',
          'A piece of your flooring, laminate or polished wood to match',
          'Your architect’s or carpenter’s phone number, for quick questions',
        ],
      },
      {
        heading: 'How to reach us',
        paragraphs: [
          'We are at 81, Queta Colony, Lakadganj, Nagpur 440008, on the east side of the city. If you come by train, Nagpur Junction is the main station and Itwari station is closer to Lakadganj. Auto and cab drivers know Lakadganj well.',
          'If you drive, use the directions button on this page and allow extra time for city traffic and for loading sheets.',
        ],
      },
      {
        heading: 'Taking your sheets home',
        paragraphs: ['Full sheets are 8 or 10 feet long and must stay flat, dry and supported. Tell us your town when you call, and we will discuss transport options and any charges before you pay.'],
      },
    ],
    faqs: [
      { question: 'Which districts near Nagpur do you serve?', answer: `Nagpur, ${DISTRICT_NAMES.join(', ')}. If your town is not listed, call us and we will tell you whether we can help.` },
      { question: 'Do customers from Wardha, Amravati or Chandrapur need an appointment?', answer: 'No. We are open Monday to Saturday, 10:30 am to 8 pm, and closed on Sunday. Calling first helps us keep suitable sheets ready.' },
      { question: 'Can I choose from photos?', answer: 'Photos are good for making a shortlist. For natural veneer, we recommend seeing the actual sheets, because colour and grain differ from lot to lot.' },
    ],
    related: ['/catalogue', '/veneer-price-nagpur', '/plywood-nagpur', '/wall-panels-nagpur'],
  },
  ...BOARD_GUIDES,
};

/** Breadcrumb trail for a guide, shared by the page and its structured data. */
export function guideTrail(path: string): { name: string; path: string }[] {
  const guide = GUIDES[path];
  return [
    { name: 'Home', path: '/' },
    ...(guide.topic === 'boards' ? [] : [{ name: 'Catalogue', path: '/catalogue' }]),
    { name: guide.name, path },
  ];
}

export type CategoryGuide = { heading: string; seoTitle: string; sections: GuideSection[]; faqs: Faq[]; related: string[] };

/** Extra copy for catalogue collections, keyed by category id. */
export const CATEGORY_GUIDES: Record<string, CategoryGuide> = {
  'natural-veneer': {
    heading: 'Natural Veneers',
    seoTitle: 'Natural Wood Veneer Sheets in Nagpur | M Bros Veneers',
    sections: [
      { heading: 'Why choose natural veneer', paragraphs: ['Natural veneer is a thin slice of a real log, so every sheet has its own colour and grain. It gives you the look of solid wood on a stable panel, and it can be polished to suit your room.'] },
      { heading: 'Selecting your sheets', bullets: ['Choose from full sheets in good light.', 'Keep one room to one lot.', WET_TEST] },
    ],
    faqs: [{ question: 'Will my sheets match the photo exactly?', answer: 'Expect natural variation. The photo shows the character of the lot, and you can see the actual sheets at the showroom.' }, SIZE_FAQ],
    related: ['/veneers/teak', '/veneers/oak', '/veneers/walnut', '/veneer-price-nagpur'],
  },
  'fumed-veneer': {
    heading: 'Smoked and Fumed Veneers',
    seoTitle: 'Smoked & Fumed Veneer Sheets in Nagpur | M Bros Veneers',
    sections: [
      { heading: 'What is smoked or fumed veneer?', paragraphs: ['Fumed veneer is exposed to ammonia, which reacts with the natural tannin in woods such as oak. The wood turns a deeper brown without a painted or printed colour. Many people call the same material smoked veneer.'] },
      { heading: 'Where it works', bullets: ['Living room and bedroom feature walls', 'Cabins and meeting rooms', 'Wardrobes with black or bronze profiles', 'Dark, modern main doors'] },
    ],
    faqs: [{ question: 'Is smoked veneer stained?', answer: 'No. The darker tone comes from a reaction in the wood, not from a surface stain.' }, { question: 'Do all smoked sheets have the same shade?', answer: 'No. Shade depends on the tannin in each log, so choose all sheets for one area together.' }, SIZE_FAQ],
    related: ['/veneers/oak', '/veneer-polish-guide', '/veneer-price-nagpur', '/veneers/dyed-veneer'],
  },
  'dyed-veneer': {
    heading: 'Dyed Veneers',
    seoTitle: 'Dyed Veneer Sheets in Nagpur: Grey & Designer Shades | M Bros',
    sections: [
      { heading: 'Real grain in colours wood does not grow in', paragraphs: ['Dyed veneer starts as real wood and is coloured with dye while the grain stays visible. It is useful for greys, charcoals and other shades that a natural species cannot give you.'] },
      { heading: 'Tips for dyed veneer', bullets: ['Pick the shade next to your flooring and wall paint.', 'Order the full quantity together, because shades can differ between batches.', 'Use a clear finish and keep it out of strong direct sun.'] },
    ],
    faqs: [{ question: 'Is dyed veneer real wood?', answer: 'Yes. It is a wood veneer that has been coloured with dye.' }, SIZE_FAQ],
    related: ['/veneers/sucupira', '/veneers/recon-veneer', '/veneers/fumed-veneer', '/veneer-price-nagpur'],
  },
  'recon-veneer': {
    heading: 'Engineered (Recon) Veneers',
    seoTitle: 'Engineered & Recon Veneer Sheets in Nagpur | M Bros Veneers',
    sections: [
      { heading: 'What is recon veneer?', paragraphs: ['Recon is short for reconstituted. Thin layers of real wood are dyed, stacked, pressed into a block and sliced again to create a planned grain. It is also sold as engineered or hybrid veneer.'] },
      { heading: 'Natural or engineered?', bullets: ['Choose natural when you want each sheet to be one of a kind.', 'Choose engineered when many panels must look alike, such as offices, hotels and long wardrobes.', 'Engineered veneer also offers patterns that do not occur in nature.'] },
    ],
    faqs: [{ question: 'Is recon veneer artificial?', answer: 'It is made from real wood, but the grain pattern is designed and not grown.' }, { question: 'Does recon veneer need polish?', answer: 'Unfinished sheets do. Prefinished sheets are supplied ready to fix, so check which one you are buying.' }, SIZE_FAQ],
    related: ['/alpi-veneer-nagpur', '/veneers/burl', '/veneers/dyed-veneer', '/veneer-price-nagpur'],
  },
  'solidwood-fluted-veneer': {
    heading: 'Fluted Veneer Panels',
    seoTitle: 'Fluted Veneer Panels in Nagpur | M Bros Veneers',
    sections: [
      { heading: 'Fluted veneer panels for walls and furniture', paragraphs: ['Fluted panels have repeated vertical grooves that catch light and shadow. With a real wood surface they feel warmer than plain PVC or WPC fluted sheets, and they can be polished to match nearby veneer.'] },
      { heading: 'Plan these details', bullets: ['Groove width: narrow flutes look delicate, wide flutes look bolder.', 'Where panels join, so the rhythm of the grooves is not broken.', 'Lighting from above or the side, which brings out the texture.', 'Cleaning: grooves hold more dust than a flat panel.'] },
    ],
    faqs: [{ question: 'Fluted veneer or PVC fluted panel?', answer: 'Veneer gives a real wood surface for dry interiors. PVC and WPC are better where there is moisture or a tight budget.' }, { question: 'Can fluted veneer be used on doors?', answer: 'Yes, on interior and sheltered doors. Allow for the panel thickness at the frame, lock and handle.' }],
    related: ['/wall-panels-nagpur', '/veneers/louvre', '/veneer-for-doors', '/veneers/textured-veneer', '/veneer-polish-guide'],
  },
  'textured-veneer': {
    heading: 'Textured and Embossed Veneers',
    seoTitle: 'Textured & Embossed Veneer Sheets in Nagpur | M Bros Veneers',
    sections: [{ heading: 'Veneer you can feel', paragraphs: ['Textured, embossed and etched veneers have a worked surface with visible depth. They look best where light falls across them, such as a headboard wall, reception or TV unit.'] }, { heading: 'Good to know', bullets: ['Choose a matt polish that does not fill the texture.', 'View the sheet under side lighting before deciding.', 'Use it on one main surface and keep the rest calm.'] }],
    faqs: [SIZE_FAQ],
    related: ['/veneers/solidwood-fluted-veneer', '/veneers/oak', '/veneer-polish-guide', '/veneers/marquetry-veneer'],
  },
  'marquetry-veneer': {
    heading: 'Marquetry Veneers',
    seoTitle: 'Marquetry Veneer Designs in Nagpur | M Bros Veneers',
    sections: [{ heading: 'Patterns made from wood', paragraphs: ['Marquetry joins shaped pieces of veneer to make a pattern, from simple chevrons to detailed inlay. It suits feature walls, table tops, headboards and door centre panels.'] }, { heading: 'Before you order', bullets: ['Share a drawing with exact finished sizes.', 'Confirm the species and grain direction of each part.', 'Approve a sample with polish, because contrast changes once the wood is finished.'] }],
    faqs: [{ question: 'Can marquetry be made to my design?', answer: 'Bring your drawing or reference photo to the showroom, and we will confirm what is possible, the time needed and the price.' }],
    related: ['/veneers/burl', '/veneers/walnut', '/veneers/designer-veneer', '/veneer-for-doors'],
  },
  'prefinished-veneer': {
    heading: 'Prefinished Veneers',
    seoTitle: 'Prefinished Veneer Sheets in Nagpur | M Bros Veneers',
    sections: [{ heading: 'Real wood without polishing on site', paragraphs: ['Prefinished veneer arrives already coloured and coated. It avoids polish smell and spray dust at home and helps when time is short.'] }, { heading: 'Handle with care', bullets: ['Cut with sharp tools and keep the protective film on as long as possible.', 'Plan edge bands and joints early, because they cannot be blended with polish later.', 'Order spare material from the same batch.'] }],
    faqs: [{ question: 'Is prefinished veneer the same as laminate?', answer: 'No. Prefinished veneer has a real wood surface under its factory coating, while laminate has a printed decorative layer.' }],
    related: ['/veneer-vs-laminate', '/veneer-polish-guide', '/veneers/recon-veneer', '/veneer-price-nagpur'],
  },
  'metallic-veneer': {
    heading: 'Metallic Veneers',
    seoTitle: 'Metallic Veneer Sheets in Nagpur | M Bros Veneers',
    sections: [{ heading: 'A little shine, used well', paragraphs: ['Metallic veneers add a reflective accent to wood-heavy interiors. Use them on bar units, reception panels, wall insets or furniture details, next to a calm natural grain.'] }, { heading: 'What to check', bullets: ['See the sheet under warm and white light, as the tone changes.', 'Ask how the surface should be cut, joined and cleaned.', 'Keep it away from areas that are rubbed often.'] }],
    faqs: [],
    related: ['/veneers/designer-veneer', '/veneers/walnut', '/veneers/textured-veneer', '/catalogue'],
  },
  'designer-veneer': {
    heading: 'Designer Veneers',
    seoTitle: 'Designer Veneer Sheets in Nagpur | M Bros Veneers',
    sections: [{ heading: 'For the wall that sets the mood', paragraphs: ['Designer veneers use unusual species, layouts or colours. They suit projects where one surface leads the design, such as a lobby, cabin or living room wall.'] }, { heading: 'Working with your architect', bullets: ['Shortlist two or three sheets and view them beside your flooring and fabric.', 'Check that enough matching sheets are available.', 'Approve a polished sample before cutting.'] }],
    faqs: [SIZE_FAQ],
    related: ['/veneers/marquetry-veneer', '/veneers/burl', '/veneers/recon-veneer', '/catalogue'],
  },
  planks: {
    heading: 'Wood Planks',
    seoTitle: 'Wood Planks for Interiors in Nagpur | M Bros Veneers',
    sections: [{ heading: 'Choosing planks', paragraphs: ['Planks give a stronger sense of real timber than a flat sheet, with joints that become part of the design.'], bullets: ['Tell us whether they are for a wall, ceiling, floor or furniture, because the right product differs.', 'Check thickness, width and joint type.', 'Allow for natural movement and the wall frame behind them.'] }],
    faqs: [],
    related: ['/veneers/louvre', '/veneers/solidwood-fluted-veneer', '/veneers/teak', '/catalogue'],
  },
  louvre: {
    heading: 'Louvre Panels',
    seoTitle: 'Louvre (Louver) Panels in Nagpur | M Bros Veneers',
    sections: [{ heading: 'Louvre panels for modern walls', paragraphs: ['Louvre panels, also spelt louvers, use evenly spaced slats to add depth. They are popular behind TVs, beds and reception desks, and as partitions.'] }, { heading: 'Measure these first', bullets: ['Wall height and finished panel height', 'Switches, sockets and lights', 'Skirting and ceiling joints', 'Whether the wall is dry, because damp must be fixed first'] }],
    faqs: [{ question: 'What is the difference between louvre and fluted panels?', answer: 'Louvres usually have distinct slats with gaps or deep channels. Fluted panels have a continuous surface with repeated grooves.' }],
    related: ['/wall-panels-nagpur', '/veneers/solidwood-fluted-veneer', '/veneers/wpc-cladding', '/catalogue'],
  },
  'exterior-wall-cladding': {
    heading: 'Exterior Wall Cladding',
    seoTitle: 'Exterior Wall Cladding in Nagpur | M Bros Veneers',
    sections: [{ heading: 'Made for outside walls', paragraphs: ['Outside walls in Nagpur face strong summer sun and monsoon rain, so interior veneer is not suitable. Choose a product made for exterior use and install it on a proper frame with room for air and drainage.'] }, { heading: 'Ask before buying', bullets: ['Is this product rated for outdoor use?', 'How will its colour change in the sun?', 'Which frame, screws and joint gaps are recommended?', 'What cleaning or recoating will it need?'] }],
    faqs: [],
    related: ['/veneers/wpc-cladding', '/veneers/louvre', '/veneers/planks', '/catalogue'],
  },
  'wpc-cladding': {
    heading: 'WPC Cladding',
    seoTitle: 'WPC Cladding & Wall Panels in Nagpur | M Bros Veneers',
    sections: [{ heading: 'What is WPC?', paragraphs: ['WPC means wood plastic composite. It combines wood fibre and plastic to handle moisture better than ordinary wood panels.'] }, { heading: 'Choosing WPC panels', bullets: ['Check whether the panel is meant for interior or exterior use.', 'Compare thickness, profile and colour in daylight.', 'Follow the recommended gaps, since panels expand in heat.'] }],
    faqs: [{ question: 'Is WPC the same as wood veneer?', answer: 'No. WPC is a moulded composite. Veneer has a surface of real sliced wood and is mainly for interiors.' }],
    related: ['/wall-panels-nagpur', '/veneers/exterior-wall-cladding', '/veneers/louvre', '/veneers/solidwood-fluted-veneer'],
  },
  'ombr-veneer-gradient-veneer': {
    heading: 'Ombré and Gradient Veneers',
    seoTitle: 'Ombré & Gradient Veneer Sheets in Nagpur | M Bros Veneers',
    sections: [{ heading: 'Colour that shifts across the wall', paragraphs: ['Ombré or gradient veneer moves gradually from one shade to another. It works as a feature behind a bed, sofa or reception desk.'] }, { heading: 'Plan the direction', bullets: ['Decide whether the shade should change upwards or sideways.', 'Mark the order and direction of every sheet before cutting.', 'Keep nearby furniture plain so the gradient stands out.'] }],
    faqs: [SIZE_FAQ],
    related: ['/veneers/dyed-veneer', '/veneers/designer-veneer', '/veneers/recon-veneer', '/catalogue'],
  },
};
