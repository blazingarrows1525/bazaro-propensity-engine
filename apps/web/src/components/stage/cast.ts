/**
 * The twelve products: one for each of the categories with the highest own-brand purchase rate in the
 * exploratory analysis, in that order. Kept apart from the shapes (products.ts), so pages can use the names
 * without the 3D library.
 */
export const PRODUCTS = [
  { id: "milk", name: "Milk", category: "FLUID MILK PRODUCTS" },
  { id: "cheese", name: "Cheese", category: "CHEESE" },
  { id: "bread", name: "Bread", category: "BAKED BREAD/BUNS/ROLLS" },
  { id: "eggs", name: "Eggs", category: "EGGS" },
  { id: "cream", name: "Cream & cottage cheese", category: "MILK BY-PRODUCTS" },
  { id: "juice", name: "Chilled juice", category: "REFRGRATD JUICES/DRNKS" },
  { id: "potatoes", name: "Potatoes", category: "POTATOES" },
  { id: "ice-cream", name: "Ice cream", category: "ICE CREAM/MILK/SHERBTS" },
  { id: "soda", name: "Soft drinks", category: "SOFT DRINKS" },
  { id: "peas", name: "Frozen vegetables", category: "FRZN VEGETABLE/VEG DSH" },
  { id: "wrap", name: "Food wrap & bin bags", category: "FD WRAPS/BAGS/TRSH BG" },
  { id: "cereal", name: "Cereal", category: "COLD CEREAL" },
] as const;
export type ProductId = (typeof PRODUCTS)[number]["id"];
