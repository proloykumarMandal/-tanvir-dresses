export type Dress = {
  id: string;
  name: string;
  category: string;
  priceInr: number;
  sizes: string[];
  stock: number;
};

export const PRODUCTS: Dress[] = [
  {
    id: "td-001",
    name: "Cotton Anarkali Kurti Set",
    category: "Ethnic",
    priceInr: 1299,
    sizes: ["S", "M", "L", "XL"],
    stock: 15,
  },
  {
    id: "td-002",
    name: "Festive Silk Saree",
    category: "Saree",
    priceInr: 2499,
    sizes: ["Free Size"],
    stock: 8,
  },
];
