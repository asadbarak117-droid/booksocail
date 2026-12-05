import { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { AdminRoute, ProtectedRoute, PublicOnlyRoute } from '../auth/RouteGuards';
import AppShell from '../components/AppShell';
import BookDetailsDialog from '../components/BookDetailsDialog';
import { starterPosts, type Book, type CommunityPost } from '../features/library/model';
import DashboardPage from '../pages/DashboardPage';
import FavoritePage from '../pages/FavoritePage';
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import AdminDashboardPage from '../pages/AdminDashboardPage';
import { apiRequest } from '../services/api';

type ApiBook = {
  id: string; title: string; author: string; publisher: string | null; publishedYear: number | null;
  category: string; language: string; description: string; coverUrl: string | null;
  owner: { name: string }; rating?: number; ratingCount?: number; _count?: { ratings: number };
};

function toBook(book: ApiBook): Book {
  const coverTone = ({ Fiction: 'garden', Memoir: 'citrus', Poetry: 'noticing', Design: 'noticing', 'Historical fiction': 'pachinko' } as Record<string, string>)[book.category] ?? 'midnight';
  return {
    id: book.id, title: book.title, author: book.author, publisher: book.publisher ?? '',
    publishedYear: book.publishedYear?.toString() ?? '', category: book.category, language: book.language,
    description: book.description, coverTone, ...(book.coverUrl ? { coverUrl: book.coverUrl } : {}),
    rating: book.rating ?? 0, ratingCount: book.ratingCount ?? book._count?.ratings ?? 0, owner: book.owner.name,
  };
}

type OpenBook = { id: string; tab: 'details' | 'chat' } | null;

function toggleItem(items: string[], value: string) {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

export default function App() {
  const { user, logout, updateProfile } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [myBookIds, setMyBookIds] = useState<string[]>([]);
  const [posts, setPosts] = useState(starterPosts);
  const [savedBookIds, setSavedBookIds] = useState<string[]>([]);
  const [savedPostIds, setSavedPostIds] = useState(['post-reading-ritual']);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [query, setQuery] = useState('');
  const [openBook, setOpenBook] = useState<OpenBook>(null);

  const selectedBook = useMemo(() => books.find((book) => book.id === openBook?.id), [books, openBook]);
  const readerName = user?.name ?? 'Reader';
  const userId = user?.id;

  useEffect(() => {
    let active = true;
    void apiRequest<{ books: ApiBook[] }>({ method: 'GET', url: '/books?limit=100' })
      .then(({ books: result }) => { if (active) setBooks(result.map(toBook)); })
      .catch(() => { if (active) setBooks([]); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setSavedBookIds([]);
    setMyBookIds([]);
    setRatings({});
    if (!userId) {
      return () => { active = false; };
    }
    void apiRequest<{ favorites: { book: ApiBook }[] }>({ method: 'GET', url: '/favorites?limit=100' })
      .then(({ favorites }) => {
        if (!active) return;
        const favoriteBooks = favorites.map((favorite) => toBook(favorite.book));
        setSavedBookIds(favoriteBooks.map((book) => book.id));
        setBooks((current) => [...new Map([...current, ...favoriteBooks].map((book) => [book.id, book])).values()]);
      })
      .catch(() => { if (active) setSavedBookIds([]); });
    void apiRequest<{ books: ApiBook[] }>({ method: 'GET', url: '/books/mine?limit=100' })
      .then(({ books: result }) => {
        if (!active) return;
        const ownedBooks = result.map(toBook);
        setMyBookIds(ownedBooks.map((book) => book.id));
        setBooks((current) => [...new Map([...current, ...ownedBooks].map((book) => [book.id, book])).values()]);
      })
      .catch(() => { if (active) setMyBookIds([]); });
    return () => { active = false; };
  }, [userId]);

  function openBookDetails(book: Book, tab: 'details' | 'chat' = 'details') {
    setOpenBook({ id: book.id, tab });
    if (!userId) return;
    void apiRequest<{ rating: number | null }>({ method: 'GET', url: `/ratings/${encodeURIComponent(book.id)}/mine` })
      .then(({ rating }) => setRatings((current) => {
        const next = { ...current };
        if (rating === null) delete next[book.id];
        else next[book.id] = rating;
        return next;
      }))
      .catch(() => undefined);
  }

  function toggleBookFavorite(bookId: string) {
    const saved = savedBookIds.includes(bookId);
    setSavedBookIds((current) => saved ? current.filter((id) => id !== bookId) : [...current, bookId]);
    void apiRequest({ method: saved ? 'DELETE' : 'POST', url: `/favorites/${encodeURIComponent(bookId)}` })
      .catch(() => setSavedBookIds((current) => saved ? [...current, bookId] : current.filter((id) => id !== bookId)));
  }

  function rateBook(bookId: string, rating: number) {
    setRatings((current) => ({ ...current, [bookId]: rating }));
    void apiRequest({ method: 'POST', url: `/ratings/${encodeURIComponent(bookId)}`, data: { value: rating } })
      .catch(() => setRatings((current) => { const next = { ...current }; delete next[bookId]; return next; }));
  }

  function addPost(body: string) {
    const newPost: CommunityPost = {
      id: `reader-note-${Date.now()}`,
      author: readerName,
      handle: '@you',
      initials: readerName.slice(0, 1).toUpperCase(),
      body,
      time: 'Just now',
      tone: 'reader-note',
      likes: 0,
    };
    setPosts((current) => [newPost, ...current]);
  }

  function addBook(book: Book) {
    setBooks((current) => [book, ...current]);
    setMyBookIds((current) => [...new Set([...current, book.id])]);
  }

  const withShell = (content: React.ReactNode) => (
    <AppShell readerName={readerName} isAuthenticated={Boolean(user)} query={query} onQueryChange={setQuery} onLogout={() => { void logout(); }}>
      {content}
    </AppShell>
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={withShell(<HomePage
            books={books} posts={posts} savedBookIds={savedBookIds} savedPostIds={savedPostIds} likedPostIds={likedPostIds} query={query} readerName={readerName}
            isAuthenticated={Boolean(user)}
            onToggleBook={toggleBookFavorite}
            onTogglePost={(id) => setSavedPostIds((items) => toggleItem(items, id))}
            onLikePost={(id) => setLikedPostIds((items) => toggleItem(items, id))}
            onOpenBook={openBookDetails}
            onCreatePost={addPost}
          />)} />
        <Route element={<ProtectedRoute />}>
          <Route path="/favorite" element={withShell(<FavoritePage
            books={books} posts={posts} savedBookIds={savedBookIds} savedPostIds={savedPostIds} likedPostIds={likedPostIds} query={query}
            onToggleBook={toggleBookFavorite}
            onTogglePost={(id) => setSavedPostIds((items) => toggleItem(items, id))}
            onLikePost={(id) => setLikedPostIds((items) => toggleItem(items, id))}
            onOpenBook={openBookDetails}
          />)} />
          <Route path="/dashboard" element={withShell(<DashboardPage
            name={readerName} bio={user?.bio ?? ''} books={books} myBookIds={myBookIds} savedBookIds={savedBookIds} ratings={ratings}
            onUpdateProfile={updateProfile}
            onAddBook={addBook}
            onToggleBook={(id) => setSavedBookIds((items) => toggleItem(items, id))}
            onOpenBook={openBookDetails}
          />)} />
        </Route>
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Route>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage mode="login" />} />
          <Route path="/register" element={<LoginPage mode="register" />} />
        </Route>
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
      {selectedBook && openBook && <BookDetailsDialog
        book={selectedBook} initialTab={openBook.tab} personalRating={ratings[selectedBook.id]} isAuthenticated={Boolean(user)}
        onClose={() => setOpenBook(null)}
            onRate={rateBook}
      />}
    </BrowserRouter>
  );
}
