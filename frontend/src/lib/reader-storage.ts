import type { Book, CommunityPost } from '../features/library/model';

export type LocalChatMessage = {
  id: string;
  content: string;
  createdAt: string;
  user: { id: 'local-reader'; name: string };
};

export type LocalReaderData = {
  profile: { name: string; bio: string };
  favoriteBookIds: string[];
  savedPostIds: string[];
  likedPostIds: string[];
  ratings: Record<string, number>;
  books: Book[];
  posts: CommunityPost[];
  chats: Record<string, LocalChatMessage[]>;
};

const STORAGE_KEY = 'bookscial.reader-data.v1';

const emptyData: LocalReaderData = {
  profile: { name: 'Reader', bio: '' },
  favoriteBookIds: [],
  savedPostIds: ['post-reading-ritual'],
  likedPostIds: [],
  ratings: {},
  books: [],
  posts: [],
  chats: {},
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stringArray(value: unknown, fallback: string[]) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : fallback;
}

function isBook(value: unknown): value is Book {
  if (!isRecord(value)) return false;
  return ['id', 'title', 'author', 'publisher', 'publishedYear', 'category', 'language', 'description', 'coverTone', 'owner']
    .every((key) => typeof value[key] === 'string')
    && typeof value.rating === 'number'
    && typeof value.ratingCount === 'number';
}

function isPost(value: unknown): value is CommunityPost {
  if (!isRecord(value)) return false;
  return ['id', 'author', 'handle', 'initials', 'body', 'time', 'tone'].every((key) => typeof value[key] === 'string')
    && typeof value.likes === 'number';
}

function isChatMessage(value: unknown): value is LocalChatMessage {
  if (!isRecord(value) || !isRecord(value.user)) return false;
  return typeof value.id === 'string'
    && typeof value.content === 'string'
    && typeof value.createdAt === 'string'
    && value.user.id === 'local-reader'
    && typeof value.user.name === 'string';
}

export function readReaderData(): LocalReaderData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return emptyData;

    const profile = isRecord(parsed.profile) ? parsed.profile : {};
    const ratings = isRecord(parsed.ratings) ? Object.fromEntries(
      Object.entries(parsed.ratings).filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] >= 1 && entry[1] <= 3),
    ) : {};
    const chats = isRecord(parsed.chats) ? Object.fromEntries(
      Object.entries(parsed.chats).map(([bookId, messages]) => [bookId, Array.isArray(messages) ? messages.filter(isChatMessage) : []]),
    ) : {};

    return {
      profile: {
        name: typeof profile.name === 'string' && profile.name.trim() ? profile.name : emptyData.profile.name,
        bio: typeof profile.bio === 'string' ? profile.bio : emptyData.profile.bio,
      },
      favoriteBookIds: stringArray(parsed.favoriteBookIds, emptyData.favoriteBookIds),
      savedPostIds: stringArray(parsed.savedPostIds, emptyData.savedPostIds),
      likedPostIds: stringArray(parsed.likedPostIds, emptyData.likedPostIds),
      ratings,
      books: Array.isArray(parsed.books) ? parsed.books.filter(isBook) : emptyData.books,
      posts: Array.isArray(parsed.posts) ? parsed.posts.filter(isPost) : emptyData.posts,
      chats,
    };
  } catch {
    return emptyData;
  }
}

export function writeReaderData(data: LocalReaderData) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // If cover images exceed browser storage limits, retain the book data without image payloads.
    try {
      const booksWithoutCovers = data.books.map(({ coverUrl: _coverUrl, ...book }) => book);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, books: booksWithoutCovers }));
    } catch {
      // The current session remains usable when browser storage is unavailable.
    }
  }
}
