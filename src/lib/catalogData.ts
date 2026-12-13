export interface ProductItem {
  id: string;
  sku: string;
  name: string;
  category: "Vestidos" | "Conjuntos" | "Saídas de Praia" | "Tops & Blusas" | "Bolsas";
  price: number;
  originalPrice?: number;
  description: string;
  yarnDetails: string;
  productionDays: number;
  sizes: string[];
  colors: string[];
  image: string;
  badge?: string;
  stock: number;
  featured: boolean;
}

export const FREE_SHIPPING_THRESHOLD = 399;

export const INITIAL_CATALOG: ProductItem[] = [
  {
    id: "bf-vest-01",
    sku: "BF-VST-001",
    name: "Vestido Longo Búzios Ponto Abacaxi",
    category: "Vestidos",
    price: 589.90,
    originalPrice: 690.00,
    description: "Vestido longo confeccionado manualmente em ponto abacaxi vazado com caimento fluido, forro em malha nobre removível e amarração delicada nas costas.",
    yarnDetails: "100% Algodão Mercerizado Egípcio",
    productionDays: 7,
    sizes: ["PP", "P", "M", "G"],
    colors: ["Areia Natural", "Off-White", "Terracota"],
    image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
    badge: "Mais Vendido",
    stock: 6,
    featured: true,
  },
  {
    id: "bf-conj-02",
    sku: "BF-CNJ-002",
    name: "Conjunto Trancoso Cropped & Saia Midi",
    category: "Conjuntos",
    price: 479.00,
    description: "Conjunto artesanal composto por top cropped estruturado com bojo anatômico e saia midi de cintura alta com fenda lateral sutil.",
    yarnDetails: "Fio de Algodão Pima com toque sedoso",
    productionDays: 6,
    sizes: ["P", "M", "G"],
    colors: ["Cru", "Verde Sálvia", "Canela"],
    image: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=80",
    badge: "Edição Limitada",
    stock: 4,
    featured: true,
  },
  {
    id: "bf-said-03",
    sku: "BF-SAI-003",
    name: "Saída de Praia Paraty Manga Flare",
    category: "Saídas de Praia",
    price: 349.90,
    description: "Saída de praia leve e sofisticada com trama aberta geométrica, decote em V profundo e mangas amplas estilo flare.",
    yarnDetails: "Fio de Viscose e Algodão Ultraleve",
    productionDays: 4,
    sizes: ["Único (36 ao 44)"],
    colors: ["Branco Pérola", "Areia", "Preto Ônix"],
    image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=80",
    stock: 9,
    featured: true,
  },
  {
    id: "bf-top-04",
    sku: "BF-TOP-004",
    name: "Top Frente Única Ipanema Conchas",
    category: "Tops & Blusas",
    price: 229.90,
    description: "Top frente única com acabamento em ponto concha nas bordas, amarração ajustável no pescoço e nas costas para caimento perfeito.",
    yarnDetails: "100% Algodão Orgânico",
    productionDays: 3,
    sizes: ["PP", "P", "M", "G"],
    colors: ["Terracota", "Off-White", "Mostarda"],
    image: "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?auto=format&fit=crop&w=900&q=80",
    stock: 12,
    featured: false,
  },
  {
    id: "bf-bols-05",
    sku: "BF-BLS-005",
    name: "Bolsa Tote Leblon Trama Estruturada",
    category: "Bolsas",
    price: 289.00,
    description: "Bolsa tote artesanal de alta resistência com alças trançadas à mão, forro interno em linho cru e fecho magnético oculto.",
    yarnDetails: "Fio Náutico Premium de Polipropileno Fosco",
    productionDays: 4,
    sizes: ["Único"],
    colors: ["Palha", "Caramelo", "Café"],
    image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=80",
    badge: "Artesanal",
    stock: 7,
    featured: true,
  },
  {
    id: "bf-vest-06",
    sku: "BF-VST-006",
    name: "Vestido Midi Noronha Costas Nua",
    category: "Vestidos",
    price: 519.00,
    description: "Vestido midi elegante com decote degagê frontal, alças finas reguláveis e costas abertas com detalhe em trança manual.",
    yarnDetails: "100% Algodão Mercerizado",
    productionDays: 6,
    sizes: ["P", "M", "G"],
    colors: ["Off-White", "Dourado Areia"],
    image: "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=900&q=80",
    stock: 5,
    featured: false,
  },
];
