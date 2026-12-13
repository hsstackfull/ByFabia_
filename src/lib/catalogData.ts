export interface ProductItem {
  id: string;
  sku: string;
  name: string;
  category: "NOVIDADES" | "COLEÇÕES" | "SOB ENCOMENDA" | "ATELIÊ";
  price: number;
  description: string;
  yarnDetails: string;
  productionDays: number;
  sizes: string[];
  colors: string[];
  image: string;
  stock: number;
  featured: boolean;
}

export const FREE_SHIPPING_THRESHOLD = 399;

export const INITIAL_CATALOG: ProductItem[] = [
  {
    id: "bf-vestido-calice",
    sku: "BF-AT-001",
    name: "VESTIDO CÁLICE",
    category: "ATELIÊ",
    price: 2490,
    description: "Vestido longo estruturado em crochê manual com geometria de alta-costura, decote cavado e caimento arquitetônico.",
    yarnDetails: "Algodão Egípcio & Linho",
    productionDays: 10,
    sizes: ["PP", "P", "M", "G"],
    colors: ["Cru & Preto", "Areia Natural"],
    image: "/images/vestido-calice.jpg",
    stock: 4,
    featured: true,
  },
  {
    id: "bf-conjunto-trama-prada",
    sku: "BF-AT-002",
    name: "CONJUNTO TRAMA PRADA",
    category: "COLEÇÕES",
    price: 3100,
    description: "Conjunto escultural composto por top vazado e saia em trama densa feita à mão com acabamento de ateliê.",
    yarnDetails: "Seda & Algodão Mercenizado",
    productionDays: 12,
    sizes: ["P", "M", "G"],
    colors: ["Preto Ônix", "Cru"],
    image: "/images/conjunto-trama.jpg",
    stock: 3,
    featured: true,
  },
  {
    id: "bf-top-escultural-atelie",
    sku: "BF-AT-003",
    name: "TOP ESCULTURAL ATELIÊ",
    category: "NOVIDADES",
    price: 1450,
    description: "Top artesanal com rosetas em crochê de precisão e amarração delicada, pensado para composições de alfaiataria e resort.",
    yarnDetails: "Fios de Algodão Cru",
    productionDays: 7,
    sizes: ["PP", "P", "M"],
    colors: ["Algodão Cru", "Off-White"],
    image: "/images/top-escultural.jpg",
    stock: 6,
    featured: true,
  },
  {
    id: "bf-saia-rendada-marea",
    sku: "BF-AT-004",
    name: "SAIA RENDADA MAREA",
    category: "SOB ENCOMENDA",
    price: 1980,
    description: "Saia longa com ponto rendado artesanal e barra trabalhada manualmente para movimento fluido e sofisticado.",
    yarnDetails: "Trabalho Artesanal Exclusivo",
    productionDays: 9,
    sizes: ["P", "M", "G"],
    colors: ["Marfim", "Areia"],
    image: "/images/saia-rendada.jpg",
    stock: 5,
    featured: true,
  },
];
