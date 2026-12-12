export type SeedBook = {
  id: string;
  title: string;
  author: string;
  genre: string;
  coverImageUrl: string;
  description: string;
};

export const initialBooks: SeedBook[] = [
  {
    id: "broken-rival",
    title: "Broken Rival",
    author: "Tessa Bailey",
    genre: "Romance",
    coverImageUrl: "/images/books/broken-rival.jpg",
    description: "A tender, lively romance full of complicated feelings, sharp banter, and second chances.",
  },
  {
    id: "trust",
    title: "Trust",
    author: "Hernan Diaz",
    genre: "Literary Fiction",
    coverImageUrl: "/images/books/trust.jpg",
    description: "A richly layered novel about wealth, storytelling, and the many versions of a life.",
  },
  {
    id: "married-little-christmas",
    title: "A Married Little Christmas",
    author: "Abby Jimenez",
    genre: "Romance",
    coverImageUrl: "/images/books/married-little-christmas.jpg",
    description: "A cozy holiday romance about choosing each other and finding a little magic at home.",
  },
  {
    id: "sherlock-holmes",
    title: "The Complete Sherlock Holmes",
    author: "Arthur Conan Doyle",
    genre: "Mystery",
    coverImageUrl: "/images/books/sherlock-holmes.jpg",
    description: "Classic mysteries featuring the sharp-eyed detective Sherlock Holmes and Dr. Watson.",
  },
  {
    id: "to-dream-in-darkness",
    title: "To Dream in Darkness",
    author: "Ann Liang",
    genre: "Fantasy",
    coverImageUrl: "/images/books/to-dream-in-darkness.jpg",
    description: "A dreamy, atmospheric story with a touch of the uncanny and a world worth wandering.",
  },
  {
    id: "witchcraft-for-wayward-girls",
    title: "Witchcraft for Wayward Girls",
    author: "Grady Hendrix",
    genre: "Horror",
    coverImageUrl: "/images/books/witchcraft-for-wayward-girls.jpg",
    description: "A chilling tale of young women, strange power, and the secrets hidden behind closed doors.",
  },
  {
    id: "trad-wife",
    title: "Trad Wife",
    author: "Sarah Langan",
    genre: "Thriller",
    coverImageUrl: "/images/books/trad-wife.jpg",
    description: "A sharp, unsettling thriller about identity, ambition, and a picture-perfect life.",
  },
  {
    id: "holy-bible",
    title: "The Holy Bible",
    author: "Various authors",
    genre: "Classics",
    coverImageUrl: "/images/books/holy-bible.jpg",
    description: "A foundational collection of sacred texts, poetry, stories, and teachings.",
  },
];
