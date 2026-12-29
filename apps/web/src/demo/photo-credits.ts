interface PhotoCredit {
  /** El plato de la demo que la usa. */
  dish: string;
  author: string;
  sourceUrl: string;
  license: string;
  licenseUrl: string;
}

/** De quién es cada foto de `apps/api/demo-photos`. Sus licencias piden nombrar al autor y enlazarlas. */
export const PHOTO_CREDITS: PhotoCredit[] = [
  {
    dish: "Bowl de vegetales y edamame",
    author: "FitTasteTic",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Vegan_Buddha_Bowl.jpg",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/deed.es",
  },
  {
    dish: "Ensalada César con pollo",
    author: "Prayitno",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Caesar_Salad_%26_Grilled_Chicken_(30548011308).jpg",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/deed.es",
  },
  {
    dish: "Merluza rebozada con puré",
    author: "Running Queen",
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Steinbei%C3%9Ferfilet,_gebraten,_2018-(01).jpg",
    license: "CC BY 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by/2.0/deed.es",
  },
  {
    dish: "Pollo al horno con papas",
    author: "Ceeseven",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Roast_Chicken_with_Potato_Wedges.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/deed.es",
  },
  {
    dish: "Tarta de verdura",
    author: "Timothy Muza",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Slice_of_Quiche_(Unsplash).jpg",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.es",
  },
  {
    dish: "Wok de fideos con maní",
    author: "Elli O.",
    sourceUrl: "https://commons.wikimedia.org/wiki/File:Noodle_Dish_(Unsplash).jpg",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.es",
  },
];
