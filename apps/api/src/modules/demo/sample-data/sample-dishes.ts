/** Un plato de ejemplo. Las etiquetas van por su nombre, como las carga la migración. */
export interface SampleDish {
  name: string;
  description: string;
  allergens: string[];
  diets: string[];
  price: string;
  /** Archivo de `apps/api/demo-photos`. */
  photo: string;
}

/** Los platos de la demo. Cada descripción y sus alérgenos coinciden con lo que se ve en la foto. */
export const SAMPLE_DISHES = {
  bowl: {
    name: "Bowl de vegetales y edamame",
    description: "Arroz, repollo, zanahoria, pepino, tomates cherry, cebolla morada y edamame.",
    allergens: ["Soja"],
    diets: ["Vegetariano"],
    price: "8200",
    photo: "bowl.jpg",
  },
  caesar: {
    name: "Ensalada César con pollo",
    description: "Lechuga, pollo grillado, queso, croutons y aderezo César.",
    allergens: ["Gluten", "Huevo", "Pescado", "Leche"],
    diets: [],
    price: "8900",
    photo: "ensalada-cesar.jpg",
  },
  chicken: {
    name: "Pollo al horno con papas",
    description: "Pata y muslo al horno, con gajos de papa dorados.",
    allergens: [],
    diets: [],
    price: "9500",
    photo: "pollo-papas.jpg",
  },
  hake: {
    name: "Merluza rebozada con puré",
    description: "Filet de merluza rebozado, puré de papas, panceta crocante y tomates cherry.",
    allergens: ["Gluten", "Huevo", "Pescado", "Leche"],
    diets: [],
    price: "10200",
    photo: "merluza.jpg",
  },
  noodles: {
    name: "Wok de fideos con maní",
    description: "Fideos salteados con tofu, huevo, brotes de soja, verdeo y maní tostado.",
    allergens: ["Gluten", "Huevo", "Maní", "Soja"],
    diets: ["Vegetariano"],
    price: "8600",
    photo: "wok-fideos.jpg",
  },
  quiche: {
    name: "Tarta de verdura",
    description: "Masa casera rellena de verduras de estación, huevo y queso.",
    allergens: ["Gluten", "Huevo", "Leche"],
    diets: ["Vegetariano"],
    price: "7800",
    photo: "tarta-verdura.jpg",
  },
} satisfies Record<string, SampleDish>;

export type SampleDishKey = keyof typeof SAMPLE_DISHES;

/** Qué se ofrece cada día, de lunes a viernes. Siempre hay algo vegetariano. */
export const SAMPLE_WEEK: SampleDishKey[][] = [
  ["chicken", "bowl", "quiche"],
  ["hake", "noodles", "quiche"],
  ["caesar", "chicken", "bowl"],
  ["noodles", "hake", "quiche"],
  ["caesar", "bowl", "chicken"],
];

/** Con el 30 % para el mostrador, la web vende 14 de cada plato. */
export const SAMPLE_STOCK = 20;
