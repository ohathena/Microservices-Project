const mongoose = require("mongoose");
const { DB_URL } = require("./config");

const ProductModel = require("./database/models/Product");
const artworkFor = require("./utils/product-artwork");

const PRODUCTS_PER_CATEGORY = 20;

const CATEGORIES = [
  {
    type: "monitors",
    brands: ["cradle.", "cradle. Pro", "cradle. Canvas"],
    models: [
      "Canvas 32Q Curved",
      "Canvas 27G OLED",
      "Canvas 34W Ultrawide",
      "Canvas 24F Esports",
      "Canvas 38X Creator",
      "Canvas 49S Superwide",
      "Canvas 27Q Mini-LED",
      "Canvas 32U 4K HDR",
    ],
    specs: [
      "240Hz Fast-IPS • 0.5ms GtG • 1500R Curved",
      "360Hz QD-OLED • 0.03ms • HDR TrueBlack 400",
      "180Hz Nano-IPS • 1ms • 98% DCI-P3",
      "165Hz VA • 1000 Nits Peak • G-SYNC Compatible",
      "144Hz 4K UHD • USB-C 90W PD • Factory Calibrated",
    ],
    priceRange: [229, 1499],
    banners: [
      "/images/product_monitor_front.jpg",
      "/images/product_monitor.jpg",
      "/images/product_monitor_arm.jpg",
    ],
  },
  {
    type: "gaming-pcs",
    brands: ["cradle.", "cradle. Apex", "cradle. Studio"],
    models: [
      "Apex Titan 5090",
      "Apex Nova 4080S",
      "Apex Pulse 4070Ti",
      "Apex Core 4060Ti",
      "Studio Forge Ultra",
      "Compact Mini ITX",
      "Creator Pro Z890",
      "Esports Ready R7",
    ],
    specs: [
      "RTX 5090 32GB • Core i9-14900KS • 64GB DDR5 • 4TB Gen5",
      "RTX 4080 Super • Ryzen 9 9950X • 32GB DDR5 • 2TB NVMe",
      "RTX 4070 Ti Super • Ryzen 7 9800X3D • 32GB DDR5 • 2TB",
      "RTX 4060 Ti • Core i5-14600K • 16GB DDR5 • 1TB NVMe",
    ],
    priceRange: [999, 3999],
    banners: ["/images/q9_hero.jpg", "/images/q9_dual_chamber.jpg"],
  },
  {
    type: "cases",
    brands: ["cradle.", "cradle. Q-Series"],
    models: [
      "Q9 Flow Mid-Tower",
      "Q9 Elite Dual-Chamber",
      "Q7 Air Mesh",
      "Q5 Compact ATX",
      "Q3 Mini-ITX",
      "Q9 Panoramic Glass",
    ],
    specs: [
      "Dual-Chamber • Perforated Top • Tempered Glass",
      "High-Airflow Mesh • 3x 140mm PWM Fans • USB-C Front",
      "Tool-Free Panels • Vertical GPU Ready • 360mm Rad Support",
    ],
    priceRange: [79, 279],
    banners: [
      "/images/q9_hero.jpg",
      "/images/q9_flow_top.jpg",
      "/images/q9_elite_top.jpg",
      "/images/q9_dual_chamber.jpg",
    ],
  },
  {
    type: "cooling",
    brands: ["cradle.", "cradle. Frost"],
    models: [
      "FrostByte 360 AIO",
      "FrostByte 240 AIO",
      "Arctic Tower Dual-Fan",
      "CryoFlow 120 PWM Pack",
      "CryoFlow 140 ARGB Pack",
      "LiquidLoop GPU Block",
    ],
    specs: [
      "360mm Radiator • Copper Coldplate • Whisper 21dBA",
      "LCD Pump Cap • Daisy-Chain PWM Fans • 6-Year Warranty",
      "High-Static Pressure • Fluid Dynamic Bearing • 2200 RPM",
    ],
    priceRange: [29, 269],
    banners: [
      "/images/q9_aio_cooler.jpg",
      "/images/cooling_cpu.jpg",
      "/images/cooling_gpu.jpg",
    ],
  },
  {
    type: "keyboards",
    brands: ["cradle.", "cradle. Tactile"],
    models: [
      "KeyForge 75% Gasket",
      "KeyForge TKL Rapid",
      "KeyForge 65% Wireless",
      "KeyForge Full-Size Pro",
      "KeyForge HE Hall-Effect",
    ],
    specs: [
      "Hot-Swappable • Tri-Mode Wireless • PBT Double-Shot",
      "Rapid Trigger Magnetic Switches • 8000Hz Polling • CNC Alu",
      "Gasket Mount • Poron Foam • Lubed Linear Switches",
    ],
    priceRange: [89, 249],
    banners: ["/images/product_keyboard.jpg"],
  },
  {
    type: "mice",
    brands: ["cradle.", "cradle. Glide"],
    models: [
      "GlideAir 49g Wireless",
      "GlidePro 8K Esports",
      "GlideErgo Vertical",
      "GlideMini Symmetrical",
      "GlideCarbon Magnesium",
    ],
    specs: [
      "PAW3950 30K DPI Sensor • 8000Hz Wireless • 49g Ultralight",
      "Optical Microswitches • PTFE Skates • 90h Battery",
      "Magnesium Alloy Shell • Zero-Flex • USB-C Paracord",
    ],
    priceRange: [49, 179],
    banners: ["/images/product_mouse.jpg"],
  },
  {
    type: "gpu",
    brands: ["cradle. Partner", "NVIDIA Founders", "AMD Radeon"],
    models: [
      "GeForce RTX 5090 OC",
      "GeForce RTX 5080 Gaming",
      "GeForce RTX 4080 Super",
      "GeForce RTX 4070 Ti Super",
      "Radeon RX 7900 XTX",
      "Radeon RX 7800 XT",
    ],
    specs: [
      "Triple-Fan Vapor Chamber • PCIe 5.0 • Dual BIOS",
      "Factory Overclocked • Reinforced Metal Backplate • HDMI 2.1a",
    ],
    priceRange: [479, 2199],
    banners: ["/images/cooling_gpu.jpg"],
  },
  {
    type: "cpu",
    brands: ["AMD Ryzen", "Intel Core"],
    models: [
      "Ryzen 9 9950X",
      "Ryzen 7 9800X3D",
      "Ryzen 5 9600X",
      "Core Ultra 9 285K",
      "Core i9-14900KS",
      "Core i7-14700K",
    ],
    specs: [
      "3D V-Cache • Unlocked Multiplier • PCIe 5.0 Ready",
      "24 Cores • Up to 6.2GHz Boost • DDR5 Support",
    ],
    priceRange: [249, 729],
    banners: ["/images/cooling_cpu.jpg"],
  },
  {
    type: "storage",
    brands: ["cradle. Vault", "Samsung", "WD Black"],
    models: [
      "Vault Gen5 NVMe 4TB",
      "Vault Gen5 NVMe 2TB",
      "Vault Gen4 NVMe 2TB",
      "Vault Gen4 NVMe 1TB",
      "Vault External USB4 2TB",
    ],
    specs: [
      "14,500 MB/s Read • Graphene Heatsink • 5-Year Warranty",
      "7,450 MB/s Read • TLC NAND • DRAM Cache",
    ],
    priceRange: [79, 499],
    banners: ["/images/q9_ssd_hinge.jpg"],
  },
  {
    type: "accessories",
    brands: ["cradle.", "cradle. Studio"],
    models: [
      "Dual Monitor Gas Arm",
      "Single Heavy-Duty Arm",
      "DeskMat XL Cordura",
      "Braided PSU Cable Kit",
      "Magnetic Headphone Stand",
      "Thunderbolt 4 Dock",
    ],
    specs: [
      "Aerospace Aluminum • Integrated Cable Management • VESA 75/100",
      "Water-Repellent Weave • Stitched Edges • 900x400mm",
    ],
    priceRange: [24, 249],
    banners: ["/images/product_monitor_arm.jpg", "/images/q9_suit_space.jpg"],
  },
  {
    type: "motherboards",
    brands: ["ASUS", "MSI", "Gigabyte"],
    models: ["X870E Creator", "X870E Gaming", "B850 WiFi", "Z890 Carbon", "Z890 Creator", "B760M Pro"],
    specs: ["PCIe 5.0 • DDR5 • Wi-Fi 7", "USB-C 20Gbps • 2.5Gb Ethernet • 4x M.2"],
    priceRange: [129, 699],
    banners: ["/images/q9_hero.jpg"],
  },
  {
    type: "memory",
    brands: ["Corsair", "Kingston", "G.Skill"],
    models: ["Vengeance DDR5 32GB", "Fury Beast DDR5 64GB", "Trident Z5 Neo 32GB", "Dominator Titanium 64GB", "Fury Renegade 48GB", "Vengeance DDR5 96GB"],
    specs: ["DDR5 • XMP 3.0 • Low-profile heat spreader", "DDR5 • AMD EXPO • Tuned for gaming"],
    priceRange: [69, 499],
    banners: ["/images/q9_ssd_hinge.jpg"],
  },
  {
    type: "ssd-storage",
    brands: ["Samsung", "Kingston", "WD Black"],
    models: ["990 PRO 1TB NVMe", "990 PRO 2TB NVMe", "SN850X 2TB NVMe", "KC3000 2TB NVMe", "990 EVO Plus 4TB", "SN850X 4TB NVMe"],
    specs: ["PCIe 4.0 NVMe • Up to 7,450 MB/s read", "PCIe 5.0 NVMe • Heatsink included"],
    priceRange: [59, 699],
    banners: ["/images/q9_ssd_hinge.jpg"],
  },
  {
    type: "hdd-storage",
    brands: ["Seagate", "Western Digital"],
    models: ["Barracuda 2TB", "IronWolf 4TB NAS", "IronWolf 8TB NAS", "Blue 2TB", "Black 4TB", "Exos 12TB Enterprise"],
    specs: ["3.5-inch SATA • 7200 RPM • 256MB cache", "NAS-rated • 24/7 operation • 3-year warranty"],
    priceRange: [59, 399],
    banners: ["/images/q9_ssd_hinge.jpg"],
  },
  {
    type: "power-supplies",
    brands: ["Corsair", "Seasonic", "cradle."],
    models: ["RM850x 850W", "RM1000e 1000W", "Focus GX-750", "Prime TX-1000", "RM1200x Shift", "Core GX-650"],
    specs: ["80 PLUS Gold • Fully modular • ATX 3.1", "Native 12V-2x6 • Quiet fan mode"],
    priceRange: [79, 399],
    banners: ["/images/q9_dual_chamber.jpg"],
  },
  {
    type: "cpu-coolers",
    brands: ["Noctua", "DeepCool", "cradle. Frost"],
    models: ["NH-D15 G2", "AK620 Digital", "Assassin IV", "FrostByte Tower 120", "FrostByte Tower 140", "NH-U12A chromax"],
    specs: ["Dual-tower heatsink • Quiet PWM fans", "AM5 and LGA 1851 compatible • Thermal paste included"],
    priceRange: [39, 179],
    banners: ["/images/cooling_cpu.jpg"],
  },
  {
    type: "case-fans",
    brands: ["Noctua", "Corsair", "cradle."],
    models: ["NF-A12x25 PWM", "iCUE AF120 RGB", "Flow 120 PWM 3-Pack", "Flow 140 PWM 2-Pack", "NF-A14x25 G2", "QuietFlow 120 ARGB"],
    specs: ["PWM control • Fluid dynamic bearing • Low noise", "ARGB lighting • Daisy-chain connection"],
    priceRange: [14, 99],
    banners: ["/images/q9_flow_top.jpg"],
  },
  {
    type: "liquid-cooling",
    brands: ["Corsair", "Arctic", "cradle. Frost"],
    models: ["iCUE H150i Elite 360", "Liquid Freezer III 280", "FrostByte LCD 360", "iCUE H100i 240", "Liquid Freezer III 420", "FrostByte 240 AIO"],
    specs: ["All-in-one liquid cooler • PWM fans included", "Copper cold plate • 6-year warranty"],
    priceRange: [89, 349],
    banners: ["/images/q9_aio_cooler.jpg"],
  },
  {
    type: "thermal-paste",
    brands: ["Noctua", "Thermal Grizzly", "Arctic"],
    models: ["NT-H2 3.5g", "Kryonaut 1g", "MX-6 4g", "Kryonaut Extreme 2g", "NT-H2 10g", "MX-6 8g"],
    specs: ["Non-conductive • Easy application • Long-term stability", "High thermal conductivity • For CPU and GPU"],
    priceRange: [8, 39],
    banners: ["/images/cooling_cpu.jpg"],
  },
  {
    type: "capture-cards",
    brands: ["Elgato", "AVerMedia"],
    models: ["4K X USB Capture", "4K Pro PCIe", "HD60 X External", "Live Gamer Ultra 2.1", "Live Gamer 4K 2.1", "Cam Link 4K"],
    specs: ["4K HDR capture • HDMI passthrough • Low latency", "USB-C connection • Streaming software support"],
    priceRange: [99, 399],
    banners: ["/images/product_monitor.jpg"],
  },
  {
    type: "expansion-cards",
    brands: ["ASUS", "Gigabyte", "StarTech"],
    models: ["USB 3.2 Gen 2x2 PCIe", "ThunderboltEX 4", "10Gb Ethernet PCIe", "4-Port USB-C PCIe", "Wi-Fi 7 PCIe Card", "SATA 6Gb/s 4-Port"],
    specs: ["PCIe x4 interface • Windows 11 compatible", "Low-profile bracket included • Plug and play"],
    priceRange: [29, 249],
    banners: ["/images/q9_hero.jpg"],
  },
  {
    type: "wifi-adapters",
    brands: ["ASUS", "TP-Link", "Gigabyte"],
    models: ["BE92 Wi-Fi 7 PCIe", "BE9300 USB Wi-Fi 7", "AXE5400 PCIe", "BE6500 Wi-Fi 7 USB", "GC-WBAX210 PCIe", "Archer TXE75E PCIe"],
    specs: ["Wi-Fi 7 • Bluetooth 5.4 • External antenna", "Tri-band wireless • Low-latency gaming"],
    priceRange: [29, 179],
    banners: ["/images/q9_dual_chamber.jpg"],
  },
  {
    type: "cables-accessories",
    brands: ["Corsair", "CableMod", "cradle. Studio"],
    models: ["12V-2x6 GPU Cable", "Premium Sleeved Cable Kit", "USB-C 240W Cable 2m", "DisplayPort 2.1 Cable", "Braided PCIe Cable Set", "Right-Angle HDMI 2.1 Cable"],
    specs: ["Braided sleeving • Reinforced connectors • Tested for safety", "High-speed data and video • Flexible cable jacket"],
    priceRange: [9, 129],
    banners: ["/images/q9_suit_space.jpg"],
  },
  {
    type: "audio",
    brands: ["Logitech", "SteelSeries", "HyperX"],
    models: ["G Pro X 2 Headset", "Arctis Nova 7 Wireless", "Cloud III Wired Headset", "QuadCast 2 Microphone", "Blue Yeti USB Mic", "Arena 7 Desktop Speakers"],
    specs: ["Clear voice capture • Multi-platform compatibility", "Wireless audio • Comfortable all-day fit"],
    priceRange: [49, 399],
    banners: ["/images/product_keyboard.jpg"],
  },
  {
    type: "webcams",
    brands: ["Logitech", "Elgato"],
    models: ["MX Brio 4K Webcam", "Facecam MK.2", "StreamCam Full HD", "Brio 500 USB-C", "Facecam Pro 4K60", "C920 HD Pro"],
    specs: ["Autofocus • Dual noise-reducing microphones", "USB-C • Adjustable field of view • Privacy shutter"],
    priceRange: [49, 399],
    banners: ["/images/product_monitor.jpg"],
  },
  {
    type: "controllers",
    brands: ["Microsoft", "Sony", "8BitDo"],
    models: ["Xbox Wireless Controller", "DualSense Wireless Controller", "Ultimate 2.4G Controller", "Xbox Elite Series 2", "Pro 2 Bluetooth Controller", "Arcade Stick for PC"],
    specs: ["Wireless and wired modes • Customizable controls", "Bluetooth • USB-C charging • PC compatible"],
    priceRange: [39, 199],
    banners: ["/images/product_keyboard.jpg"],
  },
  {
    type: "gaming-chairs",
    brands: ["Secretlab", "Corsair", "cradle. Studio"],
    models: ["Titan Evo Regular", "T3 Rush Fabric", "Omega Ergonomic", "Titan Evo XL", "TC100 Relaxed", "Studio Mesh Pro"],
    specs: ["Adjustable lumbar support • Multi-tilt recline", "Cold-cure foam • 4D adjustable armrests"],
    priceRange: [249, 899],
    banners: ["/images/q9_suit_space.jpg"],
  },
  {
    type: "gaming-desks",
    brands: ["Secretlab", "Arozzi", "cradle. Studio"],
    models: ["Magnus Pro Sit-Stand", "Arena Gaming Desk", "Electric Desk 160", "Magnus Metal Desk", "Arena Small Desk", "Studio L-Shape Desk"],
    specs: ["Height adjustable • Cable management tray", "Scratch-resistant surface • Stable steel frame"],
    priceRange: [199, 999],
    banners: ["/images/q9_suit_space.jpg"],
  },
  {
    type: "mouse-bungees",
    brands: ["Zowie", "Razer", "cradle. Glide"],
    models: ["Camade II Mouse Bungee", "Mouse Bungee V3 Chroma", "Glide Cable Anchor", "Camade II Divina", "Mouse Bungee V2", "Glide Desk Bungee"],
    specs: ["Flexible spring arm • Weighted non-slip base", "Cable lift reduces drag during gameplay"],
    priceRange: [19, 69],
    banners: ["/images/product_mouse.jpg"],
  },
  {
    type: "monitor-arms",
    brands: ["Ergotron", "North Bayou", "cradle. Studio"],
    models: ["LX Desk Monitor Arm", "F80 Single Monitor Arm", "HX Heavy-Duty Arm", "Single Gas Spring Arm", "Dual Monitor Arm", "Studio Premium Monitor Arm"],
    specs: ["VESA 75x75 and 100x100 • Integrated cable routing", "Gas spring adjustment • Supports up to 32-inch displays"],
    priceRange: [39, 399],
    banners: ["/images/product_monitor_arm.jpg"],
  },
  {
    type: "streaming-accessories",
    brands: ["Elgato", "Logitech", "cradle. Studio"],
    models: ["Stream Deck MK.2", "Wave Mic Arm LP", "Key Light Air", "Stream Deck Plus", "Wave XLR Interface", "Studio Boom Arm"],
    specs: ["USB connection • Customizable streaming controls", "Adjustable mounting • Built for creator setups"],
    priceRange: [49, 299],
    banners: ["/images/product_monitor_arm.jpg"],
  },
  {
    type: "cable-management",
    brands: ["Secretlab", "CableMod", "cradle. Studio"],
    models: ["Magnetic Cable Sheath", "Under-Desk Cable Tray", "Braided Cable Sleeve 2m", "Adhesive Cable Clip Set", "Desk Grommet Kit", "Modular Cable Raceway"],
    specs: ["Tool-free installation • Keeps desk cables organized", "Reusable fasteners • Fits gaming and office setups"],
    priceRange: [9, 99],
    banners: ["/images/product_monitor_arm.jpg"],
  },
  {
    type: "rgb-lighting",
    brands: ["Corsair", "NZXT", "cradle. Studio"],
    models: ["iCUE LS100 Light Strips", "Hue 2 RGB Underglow", "LC100 Case Panels", "RGB LED Strip 2m", "iCUE LT100 Smart Towers", "Studio ARGB Light Kit"],
    specs: ["Addressable RGB • Software-controlled effects", "USB or motherboard control • Easy mounting"],
    priceRange: [19, 199],
    banners: ["/images/q9_hero.jpg"],
  },
];

const EDITIONS = [
  "Matte Black",
  "Frost White",
  "Graphite Gray",
  "Stealth Edition",
  "Creator Edition",
  "Esports Pro",
  "Founders Spec",
  "Carbon Series",
  "Studio Silver",
  "Midnight Blue",
  "Limited Run",
  "Creator Series",
  "Performance Edition",
  "Stealth Pro",
  "Arctic White",
  "Carbon Fiber",
  "Anniversary Edition",
  "Tournament Ready",
  "Studio Signature",
  "Launch Edition",
];

const SUPPLIERS = [
  "cradle. Direct",
  "cradle. Hardware Labs",
  "cradle. Official D2C",
  "cradle. Certified Partner",
];

function buildProducts() {
  return CATEGORIES.flatMap((cat) =>
    Array.from({ length: PRODUCTS_PER_CATEGORY }, (_, index) => {
      const [minPrice, maxPrice] = cat.priceRange;
      const sku = `CRD-${cat.type.slice(0, 3).toUpperCase()}-${String(index + 1).padStart(2, "0")}`;
      const name = `${cat.brands[index % cat.brands.length]} ${cat.models[index % cat.models.length]} (${EDITIONS[index % EDITIONS.length]})`;

      return {
        name,
        desc: `${cat.specs[index % cat.specs.length]} • SKU ${sku} • Direct-to-Consumer hardware with a 3-year cradle. warranty.`,
        banner: artworkFor(name, cat.type),
        type: cat.type,
        unit: 5 + index * 5,
        price: Number((minPrice + ((maxPrice - minPrice) * index) / (PRODUCTS_PER_CATEGORY - 1)).toFixed(2)),
        available: true,
        suplier: SUPPLIERS[index % SUPPLIERS.length],
      };
    })
  );
}

async function seed() {
  if (!DB_URL) {
    throw new Error("MONGODB_URI is not set. Provide it in .env or environment.");
  }

  await mongoose.connect(DB_URL, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    useCreateIndex: true,
  });

  try {
    const products = buildProducts();
    const legacyBanners = new Set(CATEGORIES.flatMap(({ banners }) => banners));
    let inserted = 0;
    let updatedArtwork = 0;

    for (const category of CATEGORIES) {
      const existing = await ProductModel.find({ type: category.type }).select("name banner").lean();
      const existingByName = new Map(existing.map((product) => [product.name, product]));
      const missing = products
        .filter((product) => product.type === category.type && !existingByName.has(product.name))
        .slice(0, Math.max(0, PRODUCTS_PER_CATEGORY - existing.length));

      if (missing.length) {
        await ProductModel.insertMany(missing);
        inserted += missing.length;
      }

      const artworkUpdates = products
        .filter((product) => product.type === category.type)
        .filter((product) => {
          const current = existingByName.get(product.name);
          return current && (!current.banner || legacyBanners.has(current.banner));
        })
        .map((product) => ({
          updateOne: {
            filter: { _id: existingByName.get(product.name)._id },
            update: { $set: { banner: product.banner } },
          },
        }));

      if (artworkUpdates.length) {
        await ProductModel.bulkWrite(artworkUpdates);
        updatedArtwork += artworkUpdates.length;
      }

      console.log(`${category.type}: ${Math.max(existing.length + missing.length, PRODUCTS_PER_CATEGORY)} products`);
    }

    console.log(`Seed complete: inserted ${inserted} products and updated ${updatedArtwork} legacy images.`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  seed().catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  });
}

module.exports = { buildProducts, CATEGORIES, PRODUCTS_PER_CATEGORY };
