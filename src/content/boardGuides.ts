// Search landing pages for plywood, laminate and wall panels, plus veneer
// planning pages. Merged into GUIDES by guides.ts. Do not add brand names,
// rates or stock claims here unless the showroom has confirmed them.
// Grades and thicknesses follow BIS: IS 303:2024 (general purpose plywood)
// and IS 710:2024 (marine plywood).
import type { Guide } from './guides';

export const BOARD_GUIDES: Record<string, Guide> = {
  '/plywood-nagpur': {
    topic: 'boards',
    name: 'Plywood in Nagpur',
    title: 'Plywood Shop in Lakadganj, Nagpur | M Bros Veneers & Ply',
    description: 'Buying plywood in Nagpur? Choose the right grade and thickness, compare 18mm 8x4 sheet rates fairly, and match veneer or laminate at our Lakadganj showroom.',
    h1: 'Plywood in Nagpur',
    intro: 'M Bros Veneers & Ply supplies plywood along with the veneer and laminate that goes on top. Tell us what you are building, and we will help you pick a suitable grade and thickness.',
    sections: [
      {
        heading: 'Which plywood do you need?',
        table: {
          head: ['Where it will be used', 'Grade to ask for', 'Usual thickness'],
          rows: [
            ['Wardrobe and bed frames in dry rooms', 'MR or BWR', '18 or 19 mm'],
            ['Kitchen cabinets', 'BWR, or BWP near the sink', '18 or 19 mm'],
            ['Bathroom vanity and utility area', 'BWP or marine plywood', '18 or 19 mm'],
            ['Shelves and drawer sides', 'Same grade as the main frame', '12 to 19 mm'],
            ['Cabinet backs and drawer bottoms', 'Same grade as the main frame', '6 to 9 mm'],
            ['Wall panelling base', 'MR in dry rooms, BWR if the wall may get damp', '6 to 12 mm'],
          ],
        },
        paragraphs: ['Use this table as a starting point. Long shelves, heavy doors and tall wardrobes may need thicker board or extra support, so let your carpenter confirm the final sizes.'],
      },
      {
        heading: '18mm plywood 8x4 price: how to compare quotes',
        paragraphs: [
          'Plywood is usually quoted per sq ft. An 8x4 sheet is 32 sq ft, so multiply the rate by 32 to get the sheet price. A 7x4 sheet is 28 sq ft and a 6x4 sheet is 24 sq ft.',
          'The table only shows the arithmetic. These are not our rates. Call us for today’s price in the grade and thickness you want.',
        ],
        table: {
          head: ['If the quote is', '6x4 sheet (24 sq ft)', '7x4 sheet (28 sq ft)', '8x4 sheet (32 sq ft)'],
          rows: [
            ['₹50 per sq ft', '₹1,200', '₹1,400', '₹1,600'],
            ['₹75 per sq ft', '₹1,800', '₹2,100', '₹2,400'],
            ['₹100 per sq ft', '₹2,400', '₹2,800', '₹3,200'],
            ['₹125 per sq ft', '₹3,000', '₹3,500', '₹4,000'],
          ],
        },
      },
      {
        heading: 'Before you compare two shops',
        bullets: [
          'Ask for the same grade, thickness and sheet size from both.',
          'Ask whether GST, loading and transport are included.',
          'Look for the ISI mark, the standard number and the licence number on the sheet itself.',
          'Measure the thickness. A sheet sold as 18 mm should be close to 18 mm.',
          'Check the edges for gaps and the face for bubbles, and see that the sheet lies flat.',
        ],
      },
      {
        heading: 'Choose the plywood and the finish together',
        paragraphs: ['The plywood gives strength, and the veneer or laminate gives the look. When you choose both in one visit, you can check the total thickness, the edge finish and the budget before cutting starts.'],
      },
    ],
    faqs: [
      { question: 'What is the price of 18mm plywood in Nagpur?', answer: 'It depends on the grade, core timber, brand and quantity, so two 18 mm sheets can have very different rates. Send us your grade and number of sheets, and we will give you a current quote.' },
      { question: 'How much does an 18mm 8x4 plywood sheet weigh?', answer: 'Roughly 30 to 40 kg. The exact weight depends on the timber and how dense the sheet is.' },
      { question: 'Where is your plywood shop in Nagpur?', answer: 'We are at 81, Queta Colony, Lakadganj, Nagpur 440008. The showroom is open Monday to Saturday, 10:30 am to 8 pm, and closed on Sunday.' },
      { question: 'Do you supply plywood outside Nagpur?', answer: 'Call us with your town and the number of sheets. We will discuss transport options and any charges before you pay.' },
    ],
    related: ['/plywood-grades-guide', '/plywood-vs-mdf-hdhmr', '/laminates-nagpur', '/veneer-vs-plywood', '/visit-from-outside-nagpur'],
  },
  '/plywood-grades-guide': {
    topic: 'boards',
    name: 'MR, BWR and BWP plywood',
    title: 'MR vs BWR vs BWP Plywood: Grades & Thickness | M Bros',
    description: 'MR, BWR, BWP and marine (710) plywood explained simply: what each grade means, which to use for kitchens and wardrobes, and how thick it should be.',
    h1: 'MR, BWR and BWP Plywood',
    intro: 'Use MR plywood in dry rooms, BWR where there is some moisture, and BWP or marine plywood where the board may get wet often. The grade tells you how well the glue between the layers resists water.',
    sections: [
      {
        heading: 'Plywood grades compared',
        table: {
          head: ['Grade', 'Full form', 'Good for', 'Avoid'],
          rows: [
            ['MR', 'Moisture resistant', 'Wardrobes, beds, TV units and panelling in dry rooms', 'Sink units, bathrooms and damp walls'],
            ['BWR', 'Boiling water resistant', 'Kitchen cabinets and furniture that meets some moisture', 'Places that stay wet'],
            ['BWP', 'Boiling water proof', 'Sink cabinets, vanities and utility areas', 'Open rain without proper sealing'],
            ['Marine (IS 710)', 'A separate, stricter standard for marine use', 'The wettest indoor areas', 'Dry rooms, where you pay for more than you need'],
          ],
        },
        paragraphs: ['MR does not mean waterproof. Even a good BWP sheet lasts longer when its cut edges and screw holes are sealed.'],
      },
      {
        heading: 'What do 303 and 710 mean?',
        paragraphs: [
          'They are Indian Standard numbers. IS 303 covers plywood for general use, and its 2024 version has three grades: MR, BWR and BWP. IS 710 covers marine plywood.',
          'A number printed on a bill is not proof. Check the sheet for the ISI mark with the standard number and a licence number starting with CM/L. You can look up that licence number in the BIS Care app.',
        ],
      },
      {
        heading: 'Plywood thickness for each job',
        table: {
          head: ['Thickness', 'Common use'],
          rows: [
            ['3 to 4 mm', 'Curved or light decorative work, and backing for veneer'],
            ['6 to 9 mm', 'Cabinet backs, drawer bottoms and panelling'],
            ['12 mm', 'Drawer sides, light shelves and partitions'],
            ['15 to 16 mm', 'Smaller cabinets and light shutters'],
            ['18 to 19 mm', 'Wardrobes, kitchens, beds and most shutters'],
            ['25 mm', 'Table tops and long or heavily loaded shelves'],
          ],
        },
      },
      {
        heading: 'Where to save and where not to',
        bullets: [
          'Spend more on the sink cabinet, vanity and any wall with a damp problem.',
          'MR is usually enough for a bedroom wardrobe on a dry inside wall.',
          'You can use two grades in one kitchen: BWP below the sink and BWR elsewhere.',
          'Fix a leaking or damp wall first. No plywood grade cures damp.',
        ],
      },
    ],
    faqs: [
      { question: 'Which is better, MR or BWR plywood?', answer: 'BWR resists water better, so it is the safer choice for kitchens. For a wardrobe in a dry bedroom, MR is usually enough and costs less.' },
      { question: 'Is BWP the same as marine plywood?', answer: 'Not exactly. Shops often use the names together, but BWP is a grade within IS 303, while marine plywood has its own standard, IS 710. Ask which number is printed on the sheet.' },
      { question: 'Which plywood is best for a kitchen?', answer: 'Use BWR for general cabinets and BWP or marine plywood under the sink and near the dishwasher. Seal every cut edge, especially around pipe holes.' },
      { question: 'Which plywood thickness is best for a wardrobe?', answer: '18 or 19 mm is common for the frame and shutters, with 6 to 9 mm for the back. Wide shelves may need a centre support.' },
    ],
    related: ['/plywood-nagpur', '/plywood-vs-mdf-hdhmr', '/veneer-for-wardrobes', '/laminates-nagpur'],
  },
  '/plywood-vs-mdf-hdhmr': {
    topic: 'boards',
    name: 'Plywood vs MDF vs HDHMR',
    title: 'Plywood vs MDF vs HDHMR: Kitchen & Wardrobe | M Bros',
    description: 'Plywood, MDF or HDHMR for your kitchen and wardrobe? Compare water resistance, strength, finish and cost, with a simple choice for each part of the job.',
    h1: 'Plywood vs MDF vs HDHMR',
    intro: 'For most Indian homes, plywood is the safer choice for frames that carry weight. HDHMR works well for smooth shutters, and MDF suits painted or carved work in dry rooms.',
    sections: [
      {
        heading: 'Quick comparison',
        table: {
          head: ['', 'Plywood', 'HDHMR', 'MDF'],
          rows: [
            ['Made from', 'Thin wood layers glued crosswise', 'Dense wood fibre board made to resist moisture', 'Wood fibre board'],
            ['Water', 'Depends on grade; BWP is best', 'Better than ordinary MDF, but not waterproof', 'Swells easily if it gets wet'],
            ['Long shelves', 'Bends less for its weight', 'Heavy; needs support on wide spans', 'Sags sooner; needs support'],
            ['Surface', 'Good base for veneer and laminate', 'Very smooth; good for paint, laminate and routing', 'Very smooth; good for paint and carving'],
            ['Refitting screws', 'Usually handles it better', 'Drill first and use the right screws', 'Holes wear out sooner, mainly at edges'],
            ['Cost', 'Wide range, by grade', 'Often between MDF and good plywood', 'Usually the lowest'],
          ],
        },
        paragraphs: ['Quality varies between makers, and each maker favours its own board. Compare the actual sheet you will receive, not only the name.'],
      },
      {
        heading: 'What to use where',
        bullets: [
          'Kitchen cabinet frame: BWR plywood, with BWP under the sink',
          'Kitchen shutters: plywood with laminate, or HDHMR for a smooth painted or routed design',
          'Wardrobe frame: plywood',
          'Wardrobe shutters: plywood for veneer, or HDHMR for paint and grooves',
          'Carved panels and painted mouldings in dry rooms: MDF',
          'Bed frame and long shelves: plywood',
        ],
      },
      {
        heading: 'Can veneer go on MDF or HDHMR?',
        paragraphs: ['Yes. Both give a flat, smooth base for veneer. Your carpenter should balance the back of the panel with a suitable sheet, because covering only one side can make a shutter bend.'],
      },
    ],
    faqs: [
      { question: 'Is HDHMR better than plywood?', answer: 'It is smoother and more even, which helps with paint and routed designs. Plywood is usually better for load-bearing frames and for places that may get wet, if you choose the right grade.' },
      { question: 'Is HDHMR waterproof?', answer: 'No. The name stands for high density, high moisture resistance. It handles humidity better than ordinary MDF, but standing water can still damage it.' },
      { question: 'Which board is best for a wardrobe?', answer: 'A plywood frame with either plywood or HDHMR shutters is a practical choice. Choose the shutter board based on your finish: veneer, laminate or paint.' },
      { question: 'Is MDF bad for furniture?', answer: 'Not in the right place. It is good for painted and carved parts in dry rooms. Keep it away from water and avoid long unsupported shelves.' },
    ],
    related: ['/plywood-grades-guide', '/plywood-nagpur', '/laminates-nagpur', '/veneer-vs-laminate'],
  },
  '/laminates-nagpur': {
    topic: 'boards',
    name: 'Laminates (sunmica) in Nagpur',
    title: 'Laminates & Sunmica Sheets in Nagpur | M Bros Veneers & Ply',
    description: 'Choose laminate (sunmica) sheets in Nagpur for kitchens, wardrobes and offices. Thickness, matt or gloss, and matching with veneer at our Lakadganj showroom.',
    h1: 'Laminates in Nagpur',
    intro: 'Laminate, which many people call sunmica or mica, is a practical finish for kitchens, wardrobes and offices. See it beside our veneers and decide where each one makes sense.',
    sections: [
      {
        heading: 'Laminate thickness: 0.8 mm or 1 mm?',
        table: {
          head: ['Thickness', 'Common use'],
          rows: [
            ['About 0.7 mm', 'Liner laminate for the inside of cabinets'],
            ['0.8 mm', 'Low-wear furniture and budget work'],
            ['1 mm', 'Shutters, kitchens, tables and other busy surfaces'],
            ['1.25 mm and above', 'Some textured and special designs'],
          ],
        },
        paragraphs: ['Most sheets are 8x4 ft, which covers 32 sq ft. Thickness alone does not decide quality, so also check the surface, the edges and the design under good light.'],
      },
      {
        heading: 'Matt, gloss or textured?',
        bullets: [
          'Matt and suede: hide fingerprints and small marks well. A good choice for wardrobes.',
          'Gloss: bright and easy to wipe, but shows scratches and fingerprints.',
          'Textured: feels closer to wood or stone, though deep texture can hold kitchen grease.',
          'Plain light colours: make a small room look bigger and pair well with one veneer wall.',
        ],
      },
      {
        heading: 'Use laminate and veneer together',
        paragraphs: ['You do not need real wood on every surface. Put veneer on the headboard, TV wall or main door, and use a matching laminate on wardrobe sides, inner shutters and the kitchen. It saves money and polish work, and still gives you real wood where people notice it.'],
      },
      {
        heading: 'Before you buy',
        bullets: [
          'Look at a full sheet. Large patterns can surprise you when you have seen only a small sample.',
          'Hold it next to your flooring and wall colour in daylight.',
          'Buy all sheets of one design together, with a spare for future repairs.',
          'Choose the matching edge band at the same time.',
        ],
      },
    ],
    faqs: [
      { question: 'Are sunmica and laminate the same?', answer: 'Sunmica is a brand name, but in daily use people say sunmica or mica for any decorative laminate sheet.' },
      { question: 'Which laminate is best for a kitchen?', answer: 'A 1 mm laminate with a matt or lightly textured surface is a practical choice. Avoid deep texture near the stove, because grease collects in it.' },
      { question: 'Can laminate be pasted over old laminate?', answer: 'It is sometimes possible if the old sheet is firm, clean and roughened. Removing it usually gives a better result, so ask your carpenter to check first.' },
      { question: 'Does laminate need polish?', answer: 'No. It is ready to use once it is fixed. Veneer is the one that needs polish.' },
    ],
    related: ['/veneer-vs-laminate', '/plywood-nagpur', '/veneer-for-wardrobes', '/plywood-vs-mdf-hdhmr'],
  },
  '/wall-panels-nagpur': {
    topic: 'boards',
    name: 'Wall panels in Nagpur',
    title: 'Wall Panels in Nagpur: Fluted, Louvre & Veneer | M Bros',
    description: 'Planning a TV wall or headboard in Nagpur? Compare veneer, fluted, louvre, WPC and PVC wall panels for look, moisture and care before you buy.',
    h1: 'Wall Panels in Nagpur',
    intro: 'Choose veneer, fluted or louvre panels when you want the warmth of real wood in a dry room. Choose WPC or PVC where moisture is a worry or the budget is small.',
    sections: [
      {
        heading: 'Which wall panel should you choose?',
        table: {
          head: ['Panel', 'Look', 'Best place', 'Keep in mind'],
          rows: [
            ['Flat veneer', 'Real wood with natural grain', 'Living room, bedroom and office walls', 'Needs polish and a dry wall'],
            ['Fluted veneer', 'Real wood with vertical grooves', 'TV wall, headboard and reception desk', 'Grooves collect some dust'],
            ['Louvre', 'Separate slats with deep shadow lines', 'TV wall and partitions', 'Plan sockets and joints early'],
            ['WPC', 'Printed or coated wood look', 'Walls that need better moisture resistance', 'Check if it is made for indoor or outdoor use'],
            ['PVC', 'Light printed panel', 'Budget work and areas away from heat', 'Looks and feels less like real wood'],
          ],
        },
        paragraphs: ['Our strength is real wood: flat, fluted, textured and louvre styles. If another type suits your wall better, we will tell you.'],
      },
      {
        heading: 'Ideas for each room',
        bullets: [
          'TV wall: a flat veneer centre with fluted panels on one or both sides',
          'Headboard: quarter cut oak or teak up to shoulder height, with plain paint above',
          'Entrance: smoked oak or walnut with a slim metal line',
          'Office reception: burl or textured veneer on the desk, with calm veneer behind',
          'Pooja room: teak veneer with a simple marquetry or carved centre',
        ],
      },
      {
        heading: 'Get the wall ready',
        bullets: [
          'Fix damp and leaks before any panel goes up.',
          'Mark every switch, socket, TV point and AC pipe.',
          'Decide the panel direction and where the joints will fall.',
          'Plan the lights. Light from the side or above brings out grooves and texture.',
          'Measure the finished height. A 10x4 sheet can avoid a joint on a tall wall.',
        ],
      },
      {
        heading: 'How to estimate the cost',
        paragraphs: ['Multiply the wall’s width and height in feet to get its area. A wall 10 ft wide and 9 ft high is 90 sq ft. Then add an allowance for cutting, and keep separate amounts for the panel, base board, carpentry, polish and lights. Our veneer price guide has current sheet rates.'],
      },
    ],
    faqs: [
      { question: 'What is the difference between fluted panels and louvers?', answer: 'Fluted panels have a continuous surface with repeated grooves. Louvers have separate slats or much deeper channels, so the shadow is stronger.' },
      { question: 'Which wall panel is best for a damp wall?', answer: 'Repair the damp first. After that, WPC or PVC is safer than veneer on a wall that may get moist again.' },
      { question: 'Do wall panels make a room look smaller?', answer: 'Dark, deep panels on every wall can. In a small room, use one feature wall and a lighter wood such as white oak.' },
      { question: 'Can wood veneer be used in a bathroom?', answer: 'It is not a good choice near the shower or on damp walls. Use a surface made for wet areas there.' },
    ],
    related: ['/veneers/solidwood-fluted-veneer', '/veneers/louvre', '/veneers/textured-veneer', '/veneer-price-nagpur', '/veneers/walnut'],
  },
  '/veneer-for-wardrobes': {
    name: 'Veneer for wardrobes',
    title: 'Veneer for Wardrobes: Design, Sheets & Cost | M Bros Nagpur',
    description: 'How to use veneer on wardrobe doors: best woods, grain layout, sheets needed, base board and cost. Compare full sheets at our Nagpur showroom.',
    h1: 'Veneer for Wardrobes',
    intro: 'A wardrobe is often the largest wood surface in a bedroom. Straight, quiet grain usually looks best, because the lines continue neatly from one shutter to the next.',
    sections: [
      {
        heading: 'Which veneer suits your wardrobe',
        bullets: [
          'Warm and classic: quarter cut teak',
          'Light and modern: white oak with a matt polish',
          'Dark and formal: smoked oak or walnut',
          'Many identical shutters: engineered veneer, because its grain is consistent',
          'Grey or beige rooms: dyed veneer matched to the flooring',
          'One special shutter: fluted, textured or burl, with the rest plain',
        ],
      },
      {
        heading: 'How many sheets will you need?',
        paragraphs: [
          'Start with the visible front. A wardrobe 8 ft wide and 8 ft high has a 64 sq ft front, which equals two 8x4 sheets before any allowance. Side panels, a loft, drawers and grain matching all add to that.',
          'Give your carpenter the shutter sizes and ask for a cutting plan before you buy. If the shutters are taller than 8 ft, look at 10x4 sheets.',
        ],
      },
      {
        heading: 'Plan the grain',
        bullets: [
          'Vertical grain makes the wardrobe look taller, and it is easier to match.',
          'Number the sheets and shutters so that neighbouring sheets stay next to each other.',
          'For a loft, continue the same vertical line above the main shutter.',
          'Choose the handle or profile colour before the polish sample is approved.',
        ],
      },
      {
        heading: 'Where to control the cost',
        bullets: [
          'Use veneer on the shutters and visible sides, and laminate inside.',
          'Pick a plain veneer for most shutters and one feature veneer for the centre.',
          'Compare the full cost: veneer, base board, edge finish, carpentry and polish.',
        ],
      },
    ],
    faqs: [
      { question: 'Is veneer or laminate better for a wardrobe?', answer: 'Veneer gives real wood and can be repolished. Laminate costs less and needs no polish. Many people use veneer outside and laminate inside.' },
      { question: 'Can veneer be used on sliding wardrobe doors?', answer: 'Yes. The shutter must be flat and well balanced, and the final thickness and weight must suit the sliding system. Confirm both before ordering.' },
      { question: 'What thickness of ply is used under veneer for wardrobe shutters?', answer: 'Commonly 16 to 19 mm board, with the veneer sheet pasted on it. Your carpenter should confirm the total thickness for the hinges and profiles.' },
      { question: 'How do I look after a veneer wardrobe?', answer: 'Wipe it with a soft dry cloth and clean marks with a slightly damp one. Leave a small gap behind the wardrobe if the wall can get damp.' },
    ],
    related: ['/veneers/oak', '/veneers/teak', '/veneer-price-nagpur', '/veneer-sheet-size-thickness', '/veneer-vs-laminate'],
  },
  '/veneer-sheet-size-thickness': {
    name: 'Veneer sheet size and thickness',
    title: 'Veneer Sheet Size & Thickness in Feet and mm | M Bros',
    description: 'Standard veneer sheet sizes in feet and mm (8x4, 10x4), usual thickness, area covered, and an easy way to work out how many sheets you need.',
    h1: 'Veneer Sheet Size and Thickness',
    stock: 'tenByFour',
    stockHeading: '10x4 ft veneer sheets in our catalogue',
    intro: 'The most common veneer sheet is 8x4 ft, about 2440 x 1220 mm. In India, decorative veneer is usually sold on a thin plywood backing, about 3.5 to 4 mm thick in total.',
    sections: [
      {
        heading: 'Veneer sheet size chart',
        table: {
          head: ['Size in feet', 'Size in mm (about)', 'Area covered', 'Useful for'],
          rows: [
            ['8x4', '2440 x 1220', '32 sq ft', 'Doors, wardrobes and furniture'],
            ['10x4', '3050 x 1220', '40 sq ft', 'Full-height walls and tall shutters'],
            ['12x4', '3660 x 1220', '48 sq ft', 'High lobbies; only some designs, on request'],
          ],
        },
        paragraphs: ['Actual sheets can differ slightly. Measure the lot you are buying before the carpenter finalises any cutting.'],
      },
      {
        heading: 'Understanding thickness',
        paragraphs: [
          'The real wood layer on top is very thin, often around half a millimetre. The rest of the sheet is backing, which keeps the wood flat and makes it easier to paste.',
          'This is why veneer must be sanded lightly. A thicker backing does not mean a thicker wood layer, so ask about both.',
          'The sheet is then pasted on plywood, MDF or another board. For example, a 4 mm sheet on 18 mm plywood gives about 22 mm before backing or balancing sheets are added.',
        ],
      },
      {
        heading: 'Work out how many sheets you need',
        bullets: [
          'Multiply width by height in feet for each surface.',
          'Add the areas together, along with an allowance for cutting and grain matching.',
          'Divide by 32 for 8x4 sheets or by 40 for 10x4 sheets, then round up.',
          'Check the result against panel sizes. A 5 ft wide panel cannot come from a 4 ft wide sheet without a joint.',
        ],
      },
      {
        heading: 'A simple example',
        paragraphs: ['A TV wall is 12 ft wide and 10 ft high, which is 120 sq ft. Three 10x4 sheets cover it exactly, with no spare for cutting or damage. A careful buyer would take at least one more sheet from the same lot.'],
      },
    ],
    faqs: [
      { question: 'What is the size of a veneer sheet in mm?', answer: 'An 8x4 ft sheet is about 2440 x 1220 mm, and a 10x4 ft sheet is about 3050 x 1220 mm.' },
      { question: 'What is the thickness of a veneer sheet?', answer: 'Decorative veneer on plywood backing is commonly about 3.5 to 4 mm in total. The real wood layer is much thinner, often around 0.5 mm.' },
      { question: 'How many square feet is one veneer sheet?', answer: 'An 8x4 ft sheet covers 32 sq ft. A 10x4 ft sheet covers 40 sq ft.' },
      { question: 'Do I need a 10x4 sheet?', answer: 'Consider it when the wall or shutter is taller than 8 ft and you do not want a horizontal joint. Not every design comes in 10x4.' },
    ],
    related: ['/veneer-price-nagpur', '/veneer-for-wardrobes', '/veneer-for-doors', '/veneer-vs-plywood'],
  },
  '/veneer-vs-plywood': {
    name: 'Veneer vs plywood',
    title: 'Veneer vs Plywood: The Difference & Teak Ply | M Bros Nagpur',
    description: 'Veneer is the thin wood you see; plywood is the strong board under it. Learn when you need both, what teak ply means, and how it affects your cost.',
    h1: 'Veneer vs Plywood',
    intro: 'They do different jobs. Plywood is the strong board that forms the furniture. Veneer is the thin layer of beautiful wood you see on top. Most veneered furniture uses both.',
    sections: [
      {
        heading: 'The difference in one table',
        table: {
          head: ['', 'Veneer sheet', 'Plywood'],
          rows: [
            ['Purpose', 'Looks', 'Strength'],
            ['Made from', 'A thin slice of decorative wood on a backing', 'Several wood layers glued crosswise'],
            ['Usual thickness', 'About 3.5 to 4 mm with backing', '6 to 25 mm'],
            ['Chosen by', 'Species, grain, colour and lot', 'Grade, thickness and core quality'],
            ['Finish', 'Needs polish', 'Needs veneer, laminate or paint on top'],
          ],
        },
      },
      {
        heading: 'What is teak ply?',
        paragraphs: [
          'Teak ply is plywood with a thin teak veneer already pressed on one or both faces. It is not teak all the way through. The inside is ordinary plywood.',
          'It saves a pasting step and is handy for simple furniture. Separate teak veneer gives you more choice of grain and lots, and lets you choose the base plywood grade yourself.',
        ],
      },
      {
        heading: 'Which should you buy?',
        bullets: [
          'Building new furniture: buy plywood for the frame, then veneer or laminate for the surface.',
          'Improving an old, flat and sound surface: you may need only veneer.',
          'Inside a cabinet: plywood with liner laminate is enough.',
          'A large wall with matched grain: separate veneer sheets from one lot.',
          'A small, simple job: ready teak ply can be quicker.',
        ],
      },
    ],
    faqs: [
      { question: 'Is veneer stronger than plywood?', answer: 'No. A veneer sheet is a decorative surface. The plywood or board behind it gives the strength.' },
      { question: 'Is veneer costlier than plywood?', answer: 'It can be. Veneer prices depend on the species and grain, while plywood prices depend on grade and thickness. Most projects need a budget for both.' },
      { question: 'Can veneer be pasted on any plywood?', answer: 'It needs a flat, dry, clean and sound sheet. Choose the plywood grade for the room first, then paste the veneer on it.' },
      { question: 'Is teak ply the same as solid teak?', answer: 'No. Solid teak is teak all the way through. Teak ply has a thin teak surface over a plywood core.' },
    ],
    related: ['/veneers/teak', '/plywood-nagpur', '/plywood-grades-guide', '/veneer-sheet-size-thickness'],
  },
};
