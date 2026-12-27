import { useEffect, useMemo, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AdminLoginRoute, AdminRoute } from "../auth/RouteGuards";
import AppShell from "../components/AppShell";
import BookDetailsDialog from "../components/BookDetailsDialog";
import {
  starterPosts,
  type Book,
  type CommunityPost,
} from "../features/library/model";
import {
  readReaderData,
  writeReaderData,
  type LocalChatMessage,
  type LocalReaderData,
} from "../lib/reader-storage";
import AdminDashboardPage from "../pages/AdminDashboardPage";
import DashboardPage from "../pages/DashboardPage";
import FavoritePage from "../pages/FavoritePage";
import HomePage from "../pages/HomePage";
import LoginPage from "../pages/LoginPage";
import { apiRequest } from "../services/api";

type ApiBook = {
  id: string;
  title: string;
  author: string;
  publisher: string | null;
  publishedYear: number | null;
  category: string;
  language: string;
  description: string;
  coverUrl: string | null;
  owner: { name: string };
  rating?: number;
  ratingCount?: number;
  _count?: { ratings: number };
};

function toBook(book: ApiBook): Book {
  const coverTone =
    (
      {
        Fiction: "garden",
        Memoir: "citrus",
        Poetry: "noticing",
        Design: "noticing",
        "Historical fiction": "pachinko",
      } as Record<string, string>
    )[book.category] ?? "midnight";

  return {
    id: book.id,
    title: book.title,
    author: book.author,
    publisher: book.publisher ?? "",
    publishedYear: book.publishedYear?.toString() ?? "",
    category: book.category,
    language: book.language,
    description: book.description,
    coverTone,
    ...(book.coverUrl ? { coverUrl: book.coverUrl } : {}),
    rating: book.rating ?? 0,
    ratingCount: book.ratingCount ?? book._count?.ratings ?? 0,
    owner: book.owner.name,
  };
}

type OpenBook = { id: string; tab: "details" | "chat" } | null;

function toggleItem(items: string[], value: string) {
  return items.includes(value)
    ? items.filter((item) => item !== value)
    : [...items, value];
}

function newId() {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

export default function App() {
  const [readerData, setReaderData] = useState<LocalReaderData>(readReaderData);
  const [publishedBooks, setPublishedBooks] = useState<Book[]>([]);
  const [query, setQuery] = useState("");
  const [openBook, setOpenBook] = useState<OpenBook>(null);

  const books = useMemo(
    () => [
      ...new Map(
        [...publishedBooks, ...readerData.books].map((book) => [book.id, book]),
      ).values(),
    ],
    [publishedBooks, readerData.books],
  );

  const posts = useMemo(
    () => [
      ...readerData.posts,
      ...starterPosts.filter(
        (post) => !readerData.posts.some((saved) => saved.id === post.id),
      ),
    ],
    [readerData.posts],
  );

  const selectedBook = useMemo(
    () => books.find((book) => book.id === openBook?.id),
    [books, openBook],
  );

  const readerName = readerData.profile.name;

  useEffect(() => {
    writeReaderData(readerData);
  }, [readerData]);

  useEffect(() => {
    let active = true;

    void apiRequest<{ books: ApiBook[] }>({
      method: "GET",
      url: "/books?limit=100",
    })
      .then(({ books: result }) => {
        if (active) {
          setPublishedBooks(result.map(toBook));
        }
      })
      .catch(() => {
        if (active) {
          setPublishedBooks([]);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function openBookDetails(book: Book, tab: "details" | "chat" = "details") {
    setOpenBook({ id: book.id, tab });
  }

  function toggleBookFavorite(bookId: string) {
    setReaderData((current) => ({
      ...current,
      favoriteBookIds: toggleItem(current.favoriteBookIds, bookId),
    }));
  }

  function rateBook(bookId: string, rating: number) {
    setReaderData((current) => ({
      ...current,
      ratings: {
        ...current.ratings,
        [bookId]: rating,
      },
    }));
  }

  function addPost(body: string) {
    const newPost: CommunityPost = {
      id: `reader-note-${newId()}`,
      author: readerName,
      handle: "@you",
      initials: readerName.slice(0, 1).toUpperCase(),
      body,
      time: "Just now",
      tone: "reader-note",
      likes: 0,
    };

    setReaderData((current) => ({
      ...current,
      posts: [newPost, ...current.posts],
    }));
  }

  async function addBook(book: Book, pdfFile: File | null) {
    const formData = new FormData();

    formData.append("title", book.title);
    formData.append("author", book.author);
    formData.append("publisher", book.publisher ?? "");
    formData.append("publishedYear", book.publishedYear ?? "");
    formData.append("category", book.category);
    formData.append("language", book.language || "English");
    formData.append("description", book.description);

    if (book.coverUrl) {
      formData.append("coverUrl", book.coverUrl);
    }

    if (pdfFile) {
      formData.append("pdf", pdfFile);
    }

    const result = await apiRequest<{ book: ApiBook & { hasPdf?: boolean } }>({
      method: "POST",
      url: "/books",
      data: formData,
    });

    const savedBook = toBook(result.book);

    setReaderData((current) => ({
      ...current,
      books: [
        savedBook,
        ...current.books.filter((saved) => saved.id !== savedBook.id),
      ],
    }));
  }

  function updateProfile(name: string, bio: string) {
    setReaderData((current) => ({
      ...current,
      profile: { name, bio },
    }));

    return Promise.resolve();
  }

  function sendChatMessage(bookId: string, content: string) {
    const message: LocalChatMessage = {
      id: newId(),
      content,
      createdAt: new Date().toISOString(),
      user: {
        id: "local-reader",
        name: readerName,
      },
    };

    setReaderData((current) => ({
      ...current,
      chats: {
        ...current.chats,
        [bookId]: [...(current.chats[bookId] ?? []), message],
      },
    }));
  }

  function deleteChatMessage(bookId: string, messageId: string) {
    setReaderData((current) => ({
      ...current,
      chats: {
        ...current.chats,
        [bookId]: (current.chats[bookId] ?? []).filter(
          (message) => message.id !== messageId,
        ),
      },
    }));
  }

  const withShell = (content: React.ReactNode) => (
    <AppShell query={query} onQueryChange={setQuery}>
      {content}
    </AppShell>
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />

        <Route
          path="/home"
          element={withShell(
            <HomePage
              books={books}
              posts={posts}
              savedBookIds={readerData.favoriteBookIds}
              savedPostIds={readerData.savedPostIds}
              likedPostIds={readerData.likedPostIds}
              query={query}
              readerName={readerName}
              onToggleBook={toggleBookFavorite}
              onTogglePost={(id) =>
                setReaderData((current) => ({
                  ...current,
                  savedPostIds: toggleItem(current.savedPostIds, id),
                }))
              }
              onLikePost={(id) =>
                setReaderData((current) => ({
                  ...current,
                  likedPostIds: toggleItem(current.likedPostIds, id),
                }))
              }
              onOpenBook={openBookDetails}
              onCreatePost={addPost}
            />,
          )}
        />

        <Route
          path="/favorite"
          element={withShell(
            <FavoritePage
              books={books}
              posts={posts}
              savedBookIds={readerData.favoriteBookIds}
              savedPostIds={readerData.savedPostIds}
              likedPostIds={readerData.likedPostIds}
              query={query}
              onToggleBook={toggleBookFavorite}
              onTogglePost={(id) =>
                setReaderData((current) => ({
                  ...current,
                  savedPostIds: toggleItem(current.savedPostIds, id),
                }))
              }
              onLikePost={(id) =>
                setReaderData((current) => ({
                  ...current,
                  likedPostIds: toggleItem(current.likedPostIds, id),
                }))
              }
              onOpenBook={openBookDetails}
            />,
          )}
        />

        <Route
          path="/dashboard"
          element={withShell(
            <DashboardPage
              name={readerData.profile.name}
              bio={readerData.profile.bio}
              books={readerData.books}
              myBookIds={readerData.books.map((book) => book.id)}
              savedBookIds={readerData.favoriteBookIds}
              ratings={readerData.ratings}
              onUpdateProfile={updateProfile}
              onAddBook={addBook}
              onToggleBook={toggleBookFavorite}
              onOpenBook={openBookDetails}
            />,
          )}
        />

        <Route element={<AdminLoginRoute />}>
          <Route
            path="/admin/login"
            element={<LoginPage mode="login" adminAccess />}
          />
        </Route>

        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Route>

        <Route path="/login" element={<Navigate to="/home" replace />} />

        <Route path="/register" element={<Navigate to="/home" replace />} />

        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>

      {selectedBook && openBook && (
        <BookDetailsDialog
          book={selectedBook}
          initialTab={openBook.tab}
          personalRating={readerData.ratings[selectedBook.id]}
          readerName={readerName}
          messages={readerData.chats[selectedBook.id] ?? []}
          onSendMessage={(content) => sendChatMessage(selectedBook.id, content)}
          onDeleteMessage={(messageId) =>
            deleteChatMessage(selectedBook.id, messageId)
          }
          onClose={() => setOpenBook(null)}
          onRate={rateBook}
        />
      )}
    </BrowserRouter>
  );
}
