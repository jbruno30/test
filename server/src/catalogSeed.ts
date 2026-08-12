import { randomUUID } from "node:crypto";
import { db } from "./db.js";
import type { Product } from "./types.js";

const catalog: Omit<Product, "id">[] = [
  { sku: "BRK-1001", name: "1/4in Steel Hex Bolt, Zinc Plated", description: "Grade 5 zinc-plated hex head bolt, 1/4-20 thread, 1in length", category: "Fasteners", unitPrice: 0.18, uom: "each", keywords: "bolt hex fastener steel zinc grade5" },
  { sku: "BRK-1002", name: "3/8in Steel Hex Bolt, Zinc Plated", description: "Grade 5 zinc-plated hex head bolt, 3/8-16 thread, 1.5in length", category: "Fasteners", unitPrice: 0.24, uom: "each", keywords: "bolt hex fastener steel zinc grade5" },
  { sku: "BRK-1050", name: "1/4in Stainless Hex Nut", description: "18-8 stainless steel hex nut, 1/4-20 thread", category: "Fasteners", unitPrice: 0.09, uom: "each", keywords: "nut hex fastener stainless" },
  { sku: "BRK-1080", name: "Flat Washer, 1/4in Zinc", description: "Zinc-plated steel flat washer, fits 1/4in bolts", category: "Fasteners", unitPrice: 0.03, uom: "each", keywords: "washer flat zinc fastener" },
  { sku: "MTR-2010", name: "1/2 HP Single Phase AC Motor", description: "115/230V single phase, 1725 RPM, TEFC enclosure, general purpose motor", category: "Motors", unitPrice: 142.5, uom: "each", keywords: "motor ac single phase electric 1/2hp half horsepower" },
  { sku: "MTR-2020", name: "1 HP Single Phase AC Motor", description: "115/230V single phase, 1725 RPM, TEFC enclosure, general purpose motor", category: "Motors", unitPrice: 210.0, uom: "each", keywords: "motor ac single phase electric 1hp one horsepower" },
  { sku: "MTR-2050", name: "3 HP Three Phase AC Motor", description: "230/460V three phase, 1750 RPM, TEFC enclosure, industrial motor", category: "Motors", unitPrice: 415.75, uom: "each", keywords: "motor ac three phase electric 3hp industrial" },
  { sku: "BRG-3005", name: "Deep Groove Ball Bearing 6205-2RS", description: "Sealed deep groove ball bearing, 25mm bore, 52mm OD", category: "Bearings", unitPrice: 6.75, uom: "each", keywords: "bearing ball 6205 sealed 25mm" },
  { sku: "BRG-3010", name: "Deep Groove Ball Bearing 6305-2RS", description: "Sealed deep groove ball bearing, 25mm bore, 62mm OD", category: "Bearings", unitPrice: 9.2, uom: "each", keywords: "bearing ball 6305 sealed 25mm" },
  { sku: "BRG-3200", name: "Tapered Roller Bearing 30205", description: "Tapered roller bearing, 25mm bore, 52mm OD", category: "Bearings", unitPrice: 11.4, uom: "each", keywords: "bearing tapered roller 30205" },
  { sku: "BLT-4001", name: "V-Belt A38", description: "Classical A-section V-belt, 40in outside length", category: "Belts", unitPrice: 8.9, uom: "each", keywords: "belt v-belt a-section drive" },
  { sku: "BLT-4002", name: "V-Belt B60", description: "Classical B-section V-belt, 63in outside length", category: "Belts", unitPrice: 12.3, uom: "each", keywords: "belt v-belt b-section drive" },
  { sku: "HYD-5010", name: "Hydraulic Hose 1/2in SAE 100R2", description: "Two-wire braid hydraulic hose, 1/2in ID, 3000 PSI working pressure", category: "Hydraulics", unitPrice: 4.65, uom: "ft", keywords: "hydraulic hose 100r2 half inch braided" },
  { sku: "HYD-5020", name: "Hydraulic Ball Valve 1/2in NPT", description: "2-way brass hydraulic ball valve, 1/2in NPT, 3000 PSI rated", category: "Hydraulics", unitPrice: 22.1, uom: "each", keywords: "hydraulic valve ball brass npt" },
  { sku: "PMP-6001", name: "Centrifugal Water Pump 1HP", description: "Cast iron centrifugal pump, 1HP motor, 115/230V, self-priming", category: "Pumps", unitPrice: 189.99, uom: "each", keywords: "pump centrifugal water 1hp self priming" },
  { sku: "PMP-6010", name: "Submersible Sump Pump 1/3HP", description: "Thermoplastic submersible sump pump, 1/3HP, 115V, 40 GPM", category: "Pumps", unitPrice: 96.5, uom: "each", keywords: "pump submersible sump water 1/3hp" },
  { sku: "SFT-7001", name: "High-Visibility Safety Vest, Class 2", description: "ANSI Class 2 high-visibility mesh safety vest, orange, zip front", category: "Safety", unitPrice: 7.25, uom: "each", keywords: "safety vest hi-vis high visibility ansi class2" },
  { sku: "SFT-7010", name: "Hard Hat, Type 1 Class E", description: "ANSI Type 1 Class E non-vented hard hat with 4-point suspension", category: "Safety", unitPrice: 11.4, uom: "each", keywords: "hard hat helmet safety type1 classe" },
  { sku: "SFT-7020", name: "Safety Glasses, Clear Anti-Fog", description: "ANSI Z87.1 clear polycarbonate safety glasses, anti-fog coating", category: "Safety", unitPrice: 3.1, uom: "each", keywords: "safety glasses eyewear clear antifog ansi z87" },
  { sku: "ELC-8001", name: "12 AWG THHN Building Wire, Black", description: "Stranded copper THHN/THWN-2 building wire, 12 AWG, black, 500ft spool", category: "Electrical", unitPrice: 0.32, uom: "ft", keywords: "wire electrical 12awg thhn copper black" },
  { sku: "ELC-8010", name: "20A Single Pole Circuit Breaker", description: "Molded case circuit breaker, 20A, single pole, 120/240V", category: "Electrical", unitPrice: 8.4, uom: "each", keywords: "breaker circuit electrical 20a single pole" },
  { sku: "ELC-8050", name: "Weatherproof Electrical Box, 4in Square", description: "Cast aluminum weatherproof junction box, 4in square, gray", category: "Electrical", unitPrice: 14.75, uom: "each", keywords: "electrical box junction weatherproof aluminum" },
  { sku: "PLB-9001", name: "1/2in Copper Pipe, Type L", description: "Rigid copper pipe, Type L, 1/2in nominal, 10ft length", category: "Plumbing", unitPrice: 9.8, uom: "each", keywords: "copper pipe plumbing type l half inch" },
  { sku: "PLB-9010", name: "1/2in PVC Ball Valve", description: "Schedule 40 PVC ball valve, 1/2in socket, true union", category: "Plumbing", unitPrice: 6.15, uom: "each", keywords: "pvc valve ball plumbing schedule40" },
  { sku: "TLS-1101", name: "18V Cordless Drill/Driver Kit", description: "Brushless 18V cordless drill/driver, 2 batteries, charger, case", category: "Tools", unitPrice: 129.0, uom: "each", keywords: "drill cordless driver 18v brushless kit" },
  { sku: "TLS-1102", name: "18V Cordless Impact Driver Kit", description: "Brushless 18V cordless impact driver, 2 batteries, charger, case", category: "Tools", unitPrice: 139.0, uom: "each", keywords: "impact driver cordless 18v brushless kit" },
  { sku: "TLS-1150", name: "Digital Torque Wrench, 3/8in Drive", description: "Electronic torque wrench, 3/8in drive, 10-100 ft-lb range", category: "Tools", unitPrice: 84.5, uom: "each", keywords: "torque wrench digital 3/8 drive electronic" },
  { sku: "PKG-1201", name: "Corrugated Shipping Box, 12x12x12in", description: "200# test corrugated cardboard shipping box, bundle of 25", category: "Packaging", unitPrice: 1.85, uom: "each", keywords: "box shipping corrugated cardboard 12x12x12" },
  { sku: "PKG-1210", name: "Stretch Wrap Film, 18in x 1500ft", description: "Industrial hand stretch wrap film, 80 gauge, clear", category: "Packaging", unitPrice: 18.9, uom: "roll", keywords: "stretch wrap film pallet packaging" },
  { sku: "CLN-1301", name: "Industrial Degreaser, 1 Gallon", description: "Heavy-duty citrus-based industrial degreaser concentrate, 1 gallon jug", category: "Cleaning", unitPrice: 16.25, uom: "each", keywords: "degreaser cleaner industrial citrus gallon" },
];

export function seedCatalogIfEmpty(): number {
  const existing = db.prepare("SELECT COUNT(*) as count FROM products").get() as { count: number };
  if (existing.count > 0) return existing.count;

  const insert = db.prepare(
    `INSERT INTO products (id, sku, name, description, category, unitPrice, uom, keywords)
     VALUES (@id, @sku, @name, @description, @category, @unitPrice, @uom, @keywords)`
  );
  const insertMany = db.transaction((rows: Product[]) => {
    for (const row of rows) insert.run(row);
  });
  insertMany(catalog.map((p) => ({ id: randomUUID(), ...p })));
  return catalog.length;
}
