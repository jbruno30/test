import { seedCatalogIfEmpty } from "./catalogSeed.js";

const count = seedCatalogIfEmpty();
console.log(`Catalog ready with ${count} products.`);
