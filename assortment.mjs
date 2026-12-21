// Illustrative retail assortment. Keep the order stable: IDs are used by orders.
const ranges = [
  [
    "Rice & grains",
    "500 g|1 kg|2 kg|5 kg|10 kg",
    46,
    "Everyday Basmati|Traditional Basmati|Steam Basmati|Brown Basmati|Golden Sella Rice|White Sella Rice|Biryani Rice|Pulao Rice|Mini Mogra Rice|Dubar Rice|Tibar Rice|Surti Kolam|Wada Kolam|HMT Rice|Indrayani Rice|Ambemohar Rice|Sonamasuri Steam Rice|Ponni Boiled Rice|Kerala Red Rice|Gobindobhog Rice|Jeera Samba Rice|Jasmine Rice|Sticky Rice|Raw Rice|Samba Rice|Idli Rava|Durum Wheat|Sharbati Wheat|Lokwan Wheat|Emmer Wheat|Whole Ragi|Kodo Millet|Proso Millet|Browntop Millet|Pearl Millet|White Sorghum|Red Sorghum|Amaranth Grain|Pearled Barley|White Quinoa",
  ],
  [
    "Pulses & beans",
    "200 g|500 g|1 kg|2 kg|5 kg",
    32,
    "Unpolished Toor Dal|Oily Toor Dal|Organic Toor Dal|Desi Chana Dal|Unpolished Chana Dal|Split Green Moong|Organic Yellow Moong|Whole Yellow Moong|Green Gram|Whole Masoor|Split Red Lentils|Organic Masoor Dal|Black Urad Whole|White Urad Whole|Split Black Urad|Split White Urad|Unpolished Urad|Small Kabuli Chana|Jumbo Kabuli Chana|Brown Chickpeas|Roasted Bengal Gram|Green Chana|Red Rajma|Chitra Rajma|Jammu Rajma|White Kidney Beans|Pinto Beans|Dried Green Peas|Yellow Split Peas|Black Eyed Beans|Red Cowpeas|Field Beans|Butter Beans|Lima Beans|Horse Gram|Hyacinth Beans|Dried Soybeans|Whole Matki|Panchmel Dal|Mixed Sprouting Beans",
  ],
  [
    "Flours & baking",
    "100 g|200 g|500 g|1 kg|2 kg",
    25,
    "Multigrain Atta|Sharbati Atta|Khapli Atta|Stoneground Atta|Gluten Free Atta|Bajra Atta|Nachni Atta|Sattu Flour|Roasted Gram Flour|Fine Besan|Coarse Besan|Rice Flour|Red Rice Flour|Idiyappam Flour|Corn Flour|Maize Flour|Oat Flour|Barley Flour|Rajgira Flour|Buckwheat Flour|Water Chestnut Flour|Tapioca Flour|Soy Flour|Coconut Flour|Almond Flour|Urad Flour|Moong Flour|Fine Semolina|Roasted Rava|Upma Rava|Bread Flour|Self Raising Flour|Pizza Flour|Custard Powder|Vanilla Cake Mix|Chocolate Cake Mix|Brownie Mix|Bread Crumbs|Dark Chocolate Chips|Desiccated Coconut",
  ],
  [
    "Masala & seasoning",
    "25 g|50 g|100 g|200 g|500 g",
    24,
    "Byadgi Chilli Powder|Degi Mirch|Guntur Chilli Powder|Hot Paprika|Smoked Paprika|Cumin Powder|Roasted Jeera Powder|Dhania Jeera Powder|Black Pepper Powder|White Pepper Powder|Green Cardamom Powder|Cinnamon Powder|Clove Powder|Garlic Powder|Onion Powder|Nutmeg Powder|Fennel Powder|Dry Mint|Dried Basil|Italian Seasoning|Pizza Seasoning|Peri Peri Seasoning|Sandwich Masala|Milk Masala|Chai Masala|Misal Masala|Kolhapuri Masala|Kanda Lasun Masala|Konkani Masala|Pulao Masala|Paneer Masala|Kitchen Curry Powder|Rajma Masala Powder|Dal Fry Masala|Shahi Paneer Masala|Fish Curry Masala|Chicken Masala|Meat Masala|Tikka Masala|Dabeli Masala",
  ],
  [
    "Namkeen & chips",
    "30 g|60 g|100 g|200 g|400 g",
    14,
    "Classic Potato Wafers|Salt and Pepper Chips|Cheese Potato Chips|Chilli Lime Chips|Mint Potato Chips|Pudina Banana Wafers|Pepper Banana Wafers|Tapioca Chips|Salted Corn Chips|Cheese Nachos|Salsa Nachos|Masala Tortilla Chips|Baked Soya Chips|Multigrain Chips|Tomato Rings|Cheese Balls|Corn Sticks|Spicy Peanuts|Hing Peanuts|Masala Cashews|Garlic Sev|Nylon Sev|Tikha Sev|Bikaneri Bhujia|Bhavnagri Gathiya|Papdi Gathiya|Fafda|Dal Biji|Navratan Mix|Panchratan Mix|Kashmiri Mixture|South Indian Mixture|Farali Chivda|Nylon Poha Chivda|Methi Khakhra|Jeera Khakhra|Mini Bhakarwadi|Rice Chakli|Ribbon Pakoda|Masala Makhana",
  ],
  [
    "Chocolate & sweets",
    "20 g|40 g|80 g|150 g|250 g",
    25,
    "Milk Chocolate|Dark Chocolate|White Chocolate|Hazelnut Chocolate|Fruit and Nut Chocolate|Roasted Almond Chocolate|Crispy Rice Chocolate|Caramel Chocolate|Orange Chocolate|Coffee Chocolate|Mint Chocolate|Coconut Chocolate|Chocolate Peanuts|Chocolate Raisins|Milk Toffee|Coffee Toffee|Caramel Toffee|Mango Candy|Orange Candy|Cola Candy|Lychee Candy|Lemon Drops|Mint Drops|Tamarind Candy|Aam Papad|Kaccha Mango Candy|Jelly Beans|Fruit Jellies|Peanut Brittle|Sesame Brittle|Dry Fruit Chikki|Coconut Chikki|Rajgira Chikki|Soan Papdi|Kaju Katli|Besan Ladoo|Coconut Ladoo|Til Ladoo|Milk Peda|Mysore Pak",
  ],
  [
    "Cereals & mixes",
    "100 g|200 g|350 g|500 g|1 kg",
    49,
    "Honey Corn Flakes|Almond Corn Flakes|Strawberry Corn Flakes|Choco Fills|Chocolate Flakes|Crunchy Muesli|Fruit and Seed Muesli|Millet Muesli|Chocolate Muesli|No Added Sugar Muesli|Apple Cinnamon Oats|Berry Oats|Vegetable Oats|Protein Oats|Savoury Oats|Oat Bran|Chocolate Granola|Coconut Granola|Nut Granola|Cinnamon Granola|Malt Drink Mix|Chocolate Malt Mix|Badam Drink Mix|Ragi Malt|Thandai Mix|Kesar Milk Mix|Instant Idli Mix|Instant Medu Vada Mix|Ragi Dosa Mix|Moong Chilla Mix|Instant Uttapam Mix|Appam Mix|Neer Dosa Mix|Khaman Mix|Handvo Mix|Poha Mix|Sabudana Khichdi Mix|Instant Sheera Mix|Gulab Jamun Mix|Kheer Mix",
  ],
  [
    "Juice & refreshers",
    "150 ml|200 ml|500 ml|1 L|2 L",
    23,
    "Orange Nectar|Mango Nectar|Apple Nectar|Guava Nectar|Peach Nectar|Mixed Berry Juice|Red Grape Juice|Green Apple Juice|Sweet Lime Juice|Carrot Juice|Beetroot Juice|Carrot Orange Juice|Amla Juice|Jamun Juice|Pineapple Orange Juice|Mixed Citrus Juice|Apple Cranberry Juice|Mango Orange Juice|Watermelon Drink|Litchi Drink|Pineapple Drink|Orange Fruit Drink|Apple Fruit Drink|Mixed Fruit Drink|Lime Mint Cooler|Masala Lemonade|Pink Lemonade|Lemon Barley Water|Nimbu Pani|Kokum Drink|Rose Drink|Orange Fizz|Lemon Lime Soda|Masala Soda|Blackcurrant Drink|Zero Sugar Cola|Peach Tea Cooler|Mint Iced Tea|Green Iced Tea|Mango Iced Tea",
  ],
  [
    "Pickles & sauces",
    "50 g|100 g|200 g|400 g|1 kg",
    30,
    "Sweet Mango Pickle|Punjabi Mango Pickle|Andhra Avakaya|Garlic Pickle|Red Chilli Pickle|Green Chilli Pickle|Ginger Pickle|Amla Pickle|Carrot Pickle|Sweet Lime Pickle|Karela Pickle|Gongura Pickle|Mustard Mango Pickle|Chunda|Gor Keri|Tomato Chutney|Garlic Chutney|Peanut Chutney|Coconut Chutney Powder|Coriander Chutney|Date Tamarind Chutney|Idli Podi|Karivepaku Podi|Hot Tomato Sauce|Sweet Chilli Sauce|Green Chilli Dip|Red Chilli Sauce|Dark Soy Sauce|Light Soy Sauce|Schezwan Chutney|Chilli Garlic Sauce|Teriyaki Sauce|Thai Sweet Chilli Dip|Cheese Dip|Salsa Dip|Tandoori Mayonnaise|Eggless Mayonnaise|Garlic Mayonnaise|Chipotle Mayonnaise|Pizza Pasta Sauce",
  ],
  [
    "Frozen foods",
    "200 g|300 g|400 g|500 g|1 kg",
    78,
    "Frozen Green Peas|Frozen Sweet Corn|Frozen Mixed Vegetables|Frozen Spinach|Frozen Okra|Frozen French Beans|Frozen Cauliflower|Frozen Broccoli|Frozen Carrots|Frozen Mango Cubes|Frozen Strawberries|Frozen Blueberries|Frozen Coconut|Frozen Paneer Cubes|French Fries|Crinkle Fries|Peri Peri Fries|Potato Wedges|Potato Smiles|Hash Browns|Aloo Tikki|Veg Cutlet|Vegetable Nuggets|Cheese Nuggets|Corn Cheese Balls|Veg Burger Patties|Veg Spring Rolls|Mini Punjabi Samosa|Cheese Corn Samosa|Veg Momos|Paneer Momos|Veg Seekh Kebab|Hara Bhara Kebab|Frozen Plain Paratha|Frozen Aloo Paratha|Frozen Methi Paratha|Frozen Malabar Paratha|Frozen Naan|Frozen Garlic Naan|Frozen Chapati",
  ],
  [
    "Laundry & cleaning",
    "250 ml|500 ml|1 L|2 L|5 L",
    55,
    "Front Load Liquid Detergent|Top Load Liquid Detergent|Hand Wash Laundry Liquid|Delicate Fabric Wash|Wool Wash|Baby Laundry Liquid|Colour Care Detergent|Lemon Laundry Liquid|Fresh Linen Softener|Lavender Fabric Softener|Rose Fabric Conditioner|Stain Remover Liquid|Liquid Fabric Whitener|Laundry Rinse|Citrus Floor Cleaner|Lavender Floor Cleaner|Rose Floor Cleaner|Jasmine Floor Cleaner|Neem Floor Cleaner|Pine Floor Cleaner|Herbal Floor Cleaner|White Phenyl|Black Phenyl|Bathroom Cleaner|Tile Cleaner|Toilet Cleaner|Limescale Remover|Glass Cleaner|Kitchen Degreaser|Multipurpose Cleaner|Lemon Dishwash Gel|Lime Dishwash Liquid|Orange Dishwash Liquid|Aloe Dishwash Gel|Dishwasher Rinse Aid|Dishwasher Gel|Wood Surface Cleaner|Marble Floor Cleaner|Steel Cleaner|Car Wash Shampoo",
  ],
  [
    "Hair care",
    "50 ml|100 ml|200 ml|400 ml|650 ml",
    59,
    "Daily Care Shampoo|Herbal Shampoo|Aloe Shampoo|Neem Shampoo|Onion Shampoo|Coconut Shampoo|Hibiscus Shampoo|Amla Shampoo|Shikakai Shampoo|Keratin Shampoo|Volume Shampoo|Moisture Shampoo|Colour Care Shampoo|Anti Dandruff Shampoo|Tea Tree Shampoo|Charcoal Shampoo|Baby Shampoo|Gentle Kids Shampoo|Smooth Hair Conditioner|Repair Conditioner|Coconut Conditioner|Argan Conditioner|Onion Conditioner|Keratin Conditioner|Leave In Conditioner|Hair Serum|Hair Styling Gel|Curl Cream|Amla Hair Oil|Coconut Hair Oil|Almond Hair Oil|Jasmine Hair Oil|Hibiscus Hair Oil|Onion Hair Oil|Castor Hair Oil|Herbal Hair Oil|Bhringraj Hair Oil|Argan Hair Oil|Baby Hair Oil|Cooling Hair Oil",
  ],
  [
    "Bath & body",
    "50 ml|100 ml|200 ml|300 ml|500 ml",
    56,
    "Rose Body Wash|Citrus Body Wash|Lavender Body Wash|Neem Body Wash|Aloe Body Wash|Mint Shower Gel|Ocean Shower Gel|Sandalwood Body Wash|Coconut Shower Cream|Charcoal Body Wash|Baby Body Wash|Baby Bath Oil|Baby Lotion|Baby Massage Oil|Cocoa Body Lotion|Aloe Body Lotion|Shea Butter Lotion|Almond Body Lotion|Rose Body Lotion|Vitamin E Lotion|Moisturising Body Milk|Aloe Vera Gel|Rose Water|Cucumber Toner|Micellar Water|Cleansing Milk|Tea Tree Face Wash|Gentle Face Wash|Foaming Face Wash|Charcoal Face Wash|Neem Face Wash|Aloe Face Wash|Vitamin C Face Wash|Rose Hand Wash|Lime Hand Wash|Aloe Hand Wash|Neem Hand Wash|Lavender Hand Wash|Foaming Hand Wash|Liquid Hand Soap",
  ],
  [
    "Personal hygiene",
    "1 pc|2 pcs|3 pcs|4 pcs|6 pcs",
    42,
    "Soft Toothbrush|Medium Toothbrush|Sensitive Toothbrush|Kids Toothbrush|Bamboo Toothbrush|Tongue Cleaner|Toothbrush Cover|Dental Floss Spool|Travel Toothbrush|Shaving Razor|Shaving Brush|Pocket Comb|Wide Tooth Comb|Detangling Comb|Hair Brush|Nail Cutter|Pumice Stone|Bath Loofah|Bath Sponge|Shower Cap|Cotton Face Cloth|Bath Scrubber|Soap Case|Toothbrush Holder|Aloe Soap Bar|Neem Soap Bar|Sandal Soap Bar|Rose Soap Bar|Coconut Soap Bar|Baby Soap Bar|Glycerin Soap Bar|Milk Soap Bar|Charcoal Soap Bar|Lemon Soap Bar|Turmeric Soap Bar|Lavender Soap Bar|Herbal Soap Bar|Mint Soap Bar|Laundry Soap Bar|Dishwashing Bar",
  ],
  [
    "Kitchenware",
    "1 pc|2 pcs|3 pcs|4 pcs|6 pcs",
    89,
    "Steel Dinner Plate|Steel Side Plate|Steel Bowl|Steel Katori|Steel Tumbler|Steel Spoon|Steel Fork|Soup Spoon|Dessert Spoon|Tea Spoon|Serving Spoon|Rice Ladle|Soup Ladle|Slotted Spoon|Wooden Spatula|Silicone Spatula|Roti Tongs|Vegetable Peeler|Tea Strainer|Mesh Sieve|Steel Colander|Mixing Bowl|Measuring Cup|Silicone Brush|Plastic Chopping Board|Wooden Rolling Pin|Steel Lunch Box|Glass Lunch Box|Water Bottle|Insulated Flask|Plastic Tumbler|Ceramic Mug|Glass Tumbler|Melamine Plate|Soup Bowl|Coffee Cup|Saucer|Serving Tray|Coaster|Table Mat",
  ],
  [
    "Storage & utility",
    "1 pc|2 pcs|3 pcs|4 pcs|6 pcs",
    82,
    "Square Storage Box|Round Storage Box|Airtight Jar|Glass Spice Jar|Cereal Container|Steel Canister|Snack Box|Freezer Box|Fridge Basket|Fruit Basket|Vegetable Basket|Cutlery Stand|Drawer Organiser|Laundry Basket|Clothes Hanger|Trouser Hanger|Adhesive Hook|Storage Basket|Shoe Box|Document Box|Pencil Box|Travel Pouch|Shoe Bag|Saree Cover|Garment Bag|Vacuum Storage Bag|Plastic Bucket|Bath Mug|Dustbin|Soap Dish|Bathroom Caddy|Microfibre Cloth|Floor Wiper|Bottle Brush|Dish Brush|Scrub Sponge|Dustpan|Cotton Mop Head|Cleaning Duster|Toilet Brush",
  ],
  [
    "Stationery",
    "1 pc|2 pcs|5 pcs|10 pcs|12 pcs",
    21,
    "Blue Ball Pen|Black Ball Pen|Red Ball Pen|Green Ball Pen|Blue Gel Pen|Black Gel Pen|Red Gel Pen|Fine Liner|HB Pencil|2B Pencil|Mechanical Pencil|White Eraser|Pencil Sharpener|Plastic Ruler|Glue Stick|White Craft Glue Bottle|Black Marker|Blue Marker|Whiteboard Marker|Yellow Highlighter|Pink Highlighter|Orange Highlighter|Sticky Note Pad|Pocket Notebook|A5 Notebook|A4 Notebook|Long Notebook|Drawing Book|Graph Book|Exercise Book|Sketch Pad|Brown Envelope|Document Folder|Button Folder|Transparent File|Paper Tape Roll|Clear Tape Roll|Double Sided Tape Roll|Correction Pen|Staple Pin Box",
  ],
  [
    "Bed & bath linen",
    "Ivory|Teal|Navy|Grey|Rose",
    299,
    "Cotton Bath Towel|Terry Bath Towel|Microfibre Bath Towel|Striped Bath Towel|Kids Bath Towel|Cotton Hand Towel|Terry Hand Towel|Kitchen Towel|Face Towel|Gym Towel|Beach Towel|Hair Wrap Towel|Bath Mat|Cotton Door Mat|Microfibre Door Mat|Bedside Runner|Single Bedsheet|Double Bedsheet|King Bedsheet|Queen Bedsheet|Fitted Single Sheet|Fitted Double Sheet|Cotton Pillow Cover|Satin Pillow Cover|Cushion Cover|Bolster Cover|Single Blanket|Double Blanket|Fleece Throw|Cotton Dohar|Single Comforter|Double Comforter|Mattress Protector|Window Curtain|Door Curtain|Shower Curtain|Table Runner|Dining Table Cover|Apron|Oven Mitt",
  ],
  [
    "Clothing",
    "S|M|L|XL|XXL",
    319,
    "Mens Crew Neck Tee|Mens Polo Tee|Mens V Neck Tee|Mens Cotton Shirt|Mens Casual Shirt|Mens Check Shirt|Mens Printed Tee|Mens Sleeveless Tee|Mens Sports Tee|Mens Sweatshirt|Mens Hoodie|Mens Track Pants|Mens Joggers|Mens Cotton Shorts|Mens Sleep Shorts|Mens Pyjamas|Mens Cotton Vest|Mens Thermal Top|Mens Thermal Bottoms|Mens Rain Jacket|Womens Round Neck Tee|Womens V Neck Tee|Womens Printed Tee|Womens Polo Tee|Womens Cotton Kurti|Womens Tunic|Womens Casual Shirt|Womens Cotton Top|Womens Tank Top|Womens Sweatshirt|Womens Hoodie|Womens Leggings|Womens Capri Pants|Womens Joggers|Womens Track Pants|Womens Cotton Shorts|Womens Pyjamas|Womens Nightdress|Womens Thermal Top|Womens Rain Jacket",
  ],
  [
    "Dry fruit & seeds",
    "50 g|100 g|200 g|250 g|500 g",
    74,
    "Premium Almond Kernels|Sliced Almonds|Smoked Almonds|Honey Almonds|Masala Almonds|Roasted Almond Flakes|Salted Cashew Kernels|Whole Cashew W320|Whole Cashew W240|Split Cashews|Black Pepper Cashews|Chilli Cashews|Honey Cashews|Pistachio Kernels|Salted Pistachios|California Walnuts|Walnut Halves|Afghan Raisins|Green Raisins|Munakka|Dry Black Grapes|Saudi Dates|Kimia Dates|Chopped Dates|Dried Prunes|Dried Strawberries|Dried Pineapple|Dried Papaya|Dried Apple Rings|Dried Bananas|Dried Cherries|Dried Goji Berries|Roasted Pumpkin Seeds|Roasted Flax Seeds|White Sesame Seeds|Black Sesame Seeds|Roasted Sunflower Seeds|Mixed Melon Seeds|Berry Nut Mix|Premium Trail Mix",
  ],
];
export const departments = ranges.map(([label]) => label);
export const additions = ranges.flatMap(
  ([department, units, base, lines], i) => {
    const names = lines.split("|"),
      sizes = units.split("|");
    if (names.length !== 40 || sizes.length !== 5)
      throw Error(department + " " + names.length);
    const amount = (u) => parseFloat(u) * (/ (kg|L)$/.test(u) ? 1000 : 1);
    return names.flatMap((name, j) =>
      sizes.map((unit, k) => {
        const ratio =
          i === 17 || i === 18 ? 1 : amount(unit) / amount(sizes[0]);
        const price = Math.round(
          base *
            (1 + ((j * 13) % 21) / 18) *
            ratio *
            (ratio > 1 ? 1 - 0.04 * k : 1),
        );
        const variant = i === 18 ? "Size " + unit : unit;
        return [
          name + " (" + variant + ")",
          i === 17 ? "1 pc" : variant,
          price,
          (k + j) % 4 === 0 ? Math.ceil(price * 1.15) : 0,
          15 + i,
        ];
      }),
    );
  },
);
