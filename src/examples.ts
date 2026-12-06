export const EXAMPLES: Array<{ en: string; fr: string; sql: string }> = [
  {
    en: 'Big cities',
    fr: 'Grandes villes',
    sql: 'SELECT city, population FROM cities WHERE population > 2000 ORDER BY population DESC',
  },
  { en: 'Cities of one country', fr: 'Villes d’un pays', sql: "SELECT city FROM cities WHERE country = 'PT'" },
  {
    en: 'Top three, index used',
    fr: 'Top trois, index utilisé',
    sql: "SELECT city, population FROM cities WHERE country = 'DE' ORDER BY population DESC LIMIT 1",
  },
];
