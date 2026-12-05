import { useMemo, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { AdminRoute, ProtectedRoute, PublicOnlyRoute } from '../auth/RouteGuards';
import AppShell from '../components/AppShell';
import BookDetailsDialog from '../components/BookDetailsDialog';
import { starterBooks, starterPosts, type Book, type CommunityPost } from '../features/library/model';
import DashboardPage from '../pages/DashboardPage';
import FavoritePage from '../pages/FavoritePage';
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import AdminDashboardPage from '../pages/AdminDashboardPage';

type OpenBook = { id: string; tab: 'details' | 'chat' } | null;

function toggleItem(items: string[], value: string) {
  return items.includes(value) ? items.filter((item) => item !== value) : [...items, value];
}

export default function App() {
  const { user, logout, updateProfile } = useAuth();
  const [books, setBooks] = useState(starterBooks);
  const [posts, setPosts] = useState(starterPosts);
  const [savedBookIds, setSavedBookIds] = useState(['secret-garden', 'pachinko']);
  const [savedPostIds, setSavedPostIds] = useState(['post-reading-ritual']);
  const [likedPostIds, setLikedPostIds] = useState<string[]>([]);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [messages, setMessages] = useState<Record<string, string[]>>({});
  const [query, setQuery] = useState('');
  const [openBook, setOpenBook] = useState<OpenBook>(null);

  const selectedBook = useMemo(() => books.find((book) => book.id === openBook?.id), [books, openBook]);
  const readerName = user?.name ?? 'Reader';

  function openBookDetails(book: Book, tab: 'details' | 'chat' = 'details') {
    setOpenBook({ id: book.id, tab });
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
  }

  function sendRoomMessage(bookId: string, message: string) {
    setMessages((current) => ({ ...current, [bookId]: [...(current[bookId] ?? []), message] }));
  }

  const withShell = (content: React.ReactNode) => (
    <AppShell readerName={readerName} query={query} onQueryChange={setQuery} onLogout={() => { void logout(); }}>
      {content}
    </AppShell>
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage mode="login" />} />
          <Route path="/register" element={<LoginPage mode="register" />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/home" element={withShell(<HomePage
            books={books} posts={posts} savedBookIds={savedBookIds} savedPostIds={savedPostIds} likedPostIds={likedPostIds} ratings={ratings} query={query} readerName={readerName}
            onToggleBook={(id) => setSavedBookIds((items) => toggleItem(items, id))}
            onTogglePost={(id) => setSavedPostIds((items) => toggleItem(items, id))}
            onLikePost={(id) => setLikedPostIds((items) => toggleItem(items, id))}
            onOpenBook={openBookDetails}
            onCreatePost={addPost}
          />)} />
          <Route path="/favorite" element={withShell(<FavoritePage
            books={books} posts={posts} savedBookIds={savedBookIds} savedPostIds={savedPostIds} likedPostIds={likedPostIds} ratings={ratings} query={query}
            onToggleBook={(id) => setSavedBookIds((items) => toggleItem(items, id))}
            onTogglePost={(id) => setSavedPostIds((items) => toggleItem(items, id))}
            onLikePost={(id) => setLikedPostIds((items) => toggleItem(items, id))}
            onOpenBook={openBookDetails}
          />)} />
          <Route path="/dashboard" element={withShell(<DashboardPage
            name={readerName} bio={user?.bio ?? ''} books={books} savedBookIds={savedBookIds} ratings={ratings}
            onUpdateProfile={updateProfile}
            onAddBook={addBook}
            onToggleBook={(id) => setSavedBookIds((items) => toggleItem(items, id))}
            onOpenBook={openBookDetails}
          />)} />
        </Route>
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Route>
        <Route path="*" element={<Navigate to={user ? '/home' : '/login'} replace />} />
      </Routes>
      {selectedBook && openBook && <BookDetailsDialog
        book={selectedBook} initialTab={openBook.tab} personalRating={ratings[selectedBook.id]} messages={messages[selectedBook.id] ?? []}
        onClose={() => setOpenBook(null)}
        onRate={(id, rating) => setRatings((current) => ({ ...current, [id]: rating }))}
        onSendMessage={sendRoomMessage}
      />}
    </BrowserRouter>
  );
}
