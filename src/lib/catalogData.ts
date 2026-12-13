export interface CrochetProduct {
  id: string;
  slug: string;
  name: string;
  collection: string;
  yarn: string;
  craftingDays: number;
  price: number;
  freeShipping: boolean;
  colors: string[];
  sizes: string[];
  description: string;
  careGuide: string[];
  image: string;
}

export const CATALOG_PRODUCTS: CrochetProduct[] = [
  {
    id: 'bf-01',
    slug: 'vestido-calice',
    name: 'VESTIDO CÁLICE',
    collection: 'Coleção Ateliê Nº 01',
    yarn: 'Algodão Egípcio & Linho Puro',
    craftingDays: 14,
    price: 2490,
    freeShipping: false,
    colors: ['Cru Natural', 'Preto Profundo'],
    sizes: ['PP', 'P', 'M', 'G', 'SOB MEDIDA'],
    description: 'Silhueta arquitetônica tecida integralmente à mão com pontos geométricos inspirados na alfaiataria milanesa.',
    careGuide: [
      'Lavar exclusivamente à mão em água fria com sabão neutro.',
      'Não torcer; pressionar suavemente em toalha branca para retirar o excesso de água.',
      'Secar na horizontal à sombra para preservar a tensão original dos pontos.',
      'Guardar dobrado em saco de algodão respirável (nunca pendurar em cabides).'
    ],
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'bf-02',
    slug: 'conjunto-trama-prada',
    name: 'CONJUNTO TRAMA MILANO',
    collection: 'Coleção Ateliê Nº 01',
    yarn: 'Seda & Algodão Mercerizado',
    craftingDays: 18,
    price: 3100,
    freeShipping: true,
    colors: ['Preto Profundo', 'Off-White'],
    sizes: ['PP', 'P', 'M', 'G', 'SOB MEDIDA'],
    description: 'Conjunto de duas peças com estrutura encorpada, acabamento fosco e caimento impecável.',
    careGuide: [
      'Lavagem delicada à mão ou limpeza especializada a seco.',
      'Evitar contato direto com perfumes ou superfícies ásperas.',
      'Secar estendido na horizontal.',
      'Armazenar dobrado longe de luz solar direta.'
    ],
    image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'bf-03',
    slug: 'top-escultural-atelie',
    name: 'TOP ESCULTURAL ATELIÊ',
    collection: 'Coleção Ateliê Nº 01',
    yarn: 'Fios de Algodão Cru',
    craftingDays: 8,
    price: 1450,
    freeShipping: false,
    colors: ['Cru Natural', 'Areia'],
    sizes: ['PP', 'P', 'M', 'G', 'SOB MEDIDA'],
    description: 'Top estruturado com trama fechada e amarração ajustável feita sob encomenda.',
    careGuide: [
      'Lavar à mão com sabão neutro.',
      'Não utilizar alvejantes ou secadora.',
      'Secar na horizontal à sombra.'
    ],
    image: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?q=80&w=1200&auto=format&fit=crop'
  },
  {
    id: 'bf-04',
    slug: 'saia-rendada-marea',
    name: 'SAIA RENDADA MAREA',
    collection: 'Coleção Ateliê Nº 01',
    yarn: 'Trabalho Artesanal Exclusivo',
    craftingDays: 12,
    price: 1980,
    freeShipping: false,
    colors: ['Cru Natural', 'Preto Profundo'],
    sizes: ['PP', 'P', 'M', 'G', 'SOB MEDIDA'],
    description: 'Comprimento midi com barrado vazado de alta precisão e forro em seda leve.',
    careGuide: [
      'Lavar à mão separadamente em água fria.',
      'Secar na horizontal sem prender com pregadores.',
      'Passar apenas com vapor suave a distância.'
    ],
    image: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?q=80&w=1200&auto=format&fit=crop'
  }
];
