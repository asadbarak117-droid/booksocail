export type Book = {
  id: string;
  title: string;
  author: string;
  publisher: string;
  publishedYear: string;
  category: string;
  language: string;
  description: string;
  coverTone: string;
  coverUrl?: string;
  rating: number;
  ratingCount: number;
  owner: string;
};

export type CommunityPost = {
  id: string;
  author: string;
  handle: string;
  initials: string;
  body: string;
  book?: string;
  time: string;
  tone: string;
  likes: number;
};

export const categories = ['All books', 'Fiction', 'Memoir', 'Poetry', 'Design', 'Historical fiction'];

export const starterBooks: Book[] = [
  {
    id: 'secret-garden',
    title: 'The Secret Garden',
    author: 'Frances Hodgson Burnett',
    publisher: 'Harper & Brothers',
    publishedYear: '1911',
    category: 'Fiction',
    language: 'English',
    description: 'A lonely girl discovers a hidden garden and, with it, a new sense of wonder. A tender classic about friendship, nature, and the quiet work of beginning again.',
    coverTone: 'garden',
    rating: 2.8,
    ratingCount: 128,
    owner: 'Amelia Rose',
  },
  {
    id: 'midnight-library',
    title: 'The Midnight Library',
    author: 'Matt Haig',
    publisher: 'Canongate Books',
    publishedYear: '2020',
    category: 'Fiction',
    language: 'English',
    description: 'Between life and death there is a library, and within it, the chance to try another life. A thoughtful story about regret, possibility, and finding your way home.',
    coverTone: 'midnight',
    rating: 2.7,
    ratingCount: 96,
    owner: 'Nadia Farah',
  },
  {
    id: 'art-of-noticing',
    title: 'The Art of Noticing',
    author: 'Rob Walker',
    publisher: 'Knopf',
    publishedYear: '2019',
    category: 'Design',
    language: 'English',
    description: 'A playful invitation to pay closer attention to everyday life through small, creative exercises in curiosity.',
    coverTone: 'noticing',
    rating: 2.6,
    ratingCount: 42,
    owner: 'Theo Bennett',
  },
  {
    id: 'crying-in-h-mart',
    title: 'Crying in H Mart',
    author: 'Michelle Zauner',
    publisher: 'Knopf',
    publishedYear: '2021',
    category: 'Memoir',
    language: 'English',
    description: 'A moving memoir about family, food, grief, and the ways a mother’s love keeps finding its way to us.',
    coverTone: 'citrus',
    rating: 2.9,
    ratingCount: 173,
    owner: 'Samira Noor',
  },
  {
    id: 'pachinko',
    title: 'Pachinko',
    author: 'Min Jin Lee',
    publisher: 'Grand Central Publishing',
    publishedYear: '2017',
    category: 'Historical fiction',
    language: 'English',
    description: 'Four generations of one Korean family make their home in a world that was never built for them. A generous, sweeping family saga.',
    coverTone: 'pachinko',
    rating: 2.9,
    ratingCount: 204,
    owner: 'Layla K.',
  },
  {
    id: 'small-things',
    title: 'Small Things Like These',
    author: 'Claire Keegan',
    publisher: 'Grove Press',
    publishedYear: '2021',
    category: 'Fiction',
    language: 'English',
    description: 'On a winter morning in a small Irish town, one ordinary act of courage changes everything.',
    coverTone: 'winter',
    rating: 2.8,
    ratingCount: 77,
    owner: 'Mira Solis',
  },
];

export const starterPosts: CommunityPost[] = [
  {
    id: 'post-garden',
    author: 'Amelia Rose',
    handle: '@amelia.reads',
    initials: 'AR',
    body: 'Some books feel like opening a window. This one reminded me that growing takes the time it takes.',
    book: 'The Secret Garden',
    time: '18 min ago',
    tone: 'garden-note',
    likes: 24,
  },
  {
    id: 'post-reading-ritual',
    author: 'Nadia Farah',
    handle: '@nadiaafterhours',
    initials: 'NF',
    body: 'A little reading ritual for slower evenings: tea, one lamp, and a chapter with no rush to finish.',
    time: '1 hr ago',
    tone: 'ritual-note',
    likes: 39,
  },
  {
    id: 'post-pachinko',
    author: 'Layla K.',
    handle: '@laylareads',
    initials: 'LK',
    body: 'I keep thinking about the women in this story and the tiny acts of tenderness that carry a family forward.',
    book: 'Pachinko',
    time: '3 hrs ago',
    tone: 'pachinko-note',
    likes: 18,
  },
  {
    id: 'post-shelf',
    author: 'Theo Bennett',
    handle: '@theo.turns.pages',
    initials: 'TB',
    body: 'A shelf of books to lend is a lovely kind of promise. What are you passing along this week?',
    time: 'Yesterday',
    tone: 'shelf-note',
    likes: 31,
  },
];

export function getVisibleRating(book: Book, personalRating?: number) {
  if (!personalRating) return { average: book.rating, count: book.ratingCount };
  return {
    average: (book.rating * book.ratingCount + personalRating) / (book.ratingCount + 1),
    count: book.ratingCount + 1,
  };
}
