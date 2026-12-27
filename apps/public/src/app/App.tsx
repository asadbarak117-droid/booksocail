import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import {
  apiRequest,
  getApiErrorMessage,
  useAuth,
} from "@bookscial/auth-client";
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
  type LocalReaderData,
  type LocalChatMessage,
} from "../lib/reader-storage";
import DashboardPage from "../pages/DashboardPage";
import FavoritePage from "../pages/FavoritePage";
import HomePage from "../pages/HomePage";

const GUEST_FAVORITES_KEY = "bookscial-guest-favorites";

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

type ApiList<T, K extends string> = {
  [key in K]: T[];
} & {
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
};

type ApiChatMessage = {
  id: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
  };
};

type ApiChatRoom = {
  id: string;
};

type OpenBook = {
  id: string;
  tab: "details" | "chat";
} | null;

function readGuestFavorites(): string[] {
  try {
    const value = localStorage.getItem(GUEST_FAVORITES_KEY);

    if (!value) return [];

    const parsed: unknown = JSON.parse(value);

    if (
      Array.isArray(parsed) &&
      parsed.every((item) => typeof item === "string")
    ) {
      return parsed;
    }

    return [];
  } catch {
    return [];
  }
}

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

function PublicAppContent({
  openBook,
  setOpenBook,
}: {
  openBook: OpenBook;
  setOpenBook: (book: OpenBook) => void;
}) {
  const { user, isLoading, updateProfile } = useAuth();

  const [publishedBooks, setPublishedBooks] = useState<Book[]>([]);
  const [myBooks, setMyBooks] = useState<Book[]>([]);
  const [favoriteBookIds, setFavoriteBookIds] = useState<string[]>([]);
  const [guestFavoriteBookIds, setGuestFavoriteBookIds] =
    useState<string[]>(readGuestFavorites);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [readerData, setReaderData] = useState<LocalReaderData>(() =>
    readReaderData(),
  );
  const [privateDataUserId, setPrivateDataUserId] = useState<string | null>(
    null,
  );
  const [chatMessages, setChatMessages] = useState<ApiChatMessage[]>([]);
  const [chatRoomId, setChatRoomId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [actionError, setActionError] = useState("");

  const userId = user?.id;
  const hasCurrentUserData = Boolean(user && privateDataUserId === user.id);

  const visibleMyBooks = useMemo(
    () => user
      ? (hasCurrentUserData ? myBooks : [])
      : readerData.books,
    [user, hasCurrentUserData, myBooks, readerData.books],
  );

  const visibleFavoriteBookIds = user
    ? hasCurrentUserData
      ? favoriteBookIds
      : []
    : guestFavoriteBookIds;

  const visibleRatings = user
    ? (hasCurrentUserData ? ratings : {})
    : readerData.ratings;

  const books = useMemo(
    () => [
      ...new Map(
        [...publishedBooks, ...visibleMyBooks].map((book) => [book.id, book]),
      ).values(),
    ],
    [publishedBooks, visibleMyBooks],
  );

  const selectedBook = useMemo(
    () => books.find((book) => book.id === openBook?.id),
    [books, openBook],
  );

  const posts = useMemo(() => {
    const localPosts = readerData.posts;
    const localIds = new Set(localPosts.map((post) => post.id));

    return [
      ...localPosts,
      ...starterPosts.filter((post) => !localIds.has(post.id)),
    ];
  }, [readerData.posts]);

  const savedPostIds = readerData.savedPostIds;
  const likedPostIds = readerData.likedPostIds;

  // Save local community content and reader preferences.
  useEffect(() => {
    writeReaderData(readerData);
  }, [readerData]);

  // Save guest favorites in this browser.
  useEffect(() => {
    if (user) return;

    try {
      localStorage.setItem(
        GUEST_FAVORITES_KEY,
        JSON.stringify(guestFavoriteBookIds),
      );
    } catch {
      // The public library remains usable if browser storage is unavailable.
    }
  }, [guestFavoriteBookIds, user]);

  // Load public books.
  useEffect(() => {
    let active = true;

    async function loadBooks() {
      try {
        const result = await apiRequest<{ books: ApiBook[] }>({
          method: "GET",
          url: "/books?limit=100",
        });

        if (active) {
          setPublishedBooks(result.books.map(toBook));
        }
      } catch (error) {
        if (active) {
          setActionError(
            getApiErrorMessage(error, "The library could not be loaded."),
          );
        }
      }
    }

    void loadBooks();

    return () => {
      active = false;
    };
  }, []);

  // Load the signed-in reader's books and favorites.
  useEffect(() => {
    let active = true;

    if (isLoading || !userId) {
      setMyBooks([]);
      setFavoriteBookIds([]);
      setRatings({});
      setPrivateDataUserId(null);

      return () => {
        active = false;
      };
    }

    const currentUserId = userId;

    async function loadPrivateData() {
      setActionError("");

      try {
        const [bookResult, favoriteResult] = await Promise.all([
          apiRequest<{ books: ApiBook[] }>({
            method: "GET",
            url: "/books/mine?limit=100",
          }),
          apiRequest<ApiList<{ book: { id: string } }, "favorites">>({
            method: "GET",
            url: "/favorites?limit=100",
          }),
        ]);

        if (!active) return;

        setMyBooks(bookResult.books.map(toBook));

        setFavoriteBookIds(
          favoriteResult.favorites.map((favorite) => favorite.book.id),
        );

        setPrivateDataUserId(currentUserId);
      } catch (error) {
        if (active) {
          setActionError(
            getApiErrorMessage(error, "Your library data could not be loaded."),
          );
        }
      }
    }

    void loadPrivateData();

    return () => {
      active = false;
    };
  }, [isLoading, userId]);

  // Load the current reader's rating for the selected book.
  useEffect(() => {
    let active = true;

    if (!userId || !selectedBook) {
      return () => {
        active = false;
      };
    }

    const currentBookId = selectedBook.id;

    async function loadMyRating() {
      try {
        const result = await apiRequest<{
          rating: number | null;
        }>({
          method: "GET",
          url: `/ratings/${encodeURIComponent(currentBookId)}/mine`,
        });

        if (!active) return;

        setRatings((current) => {
          const next = { ...current };

          if (result.rating !== null) {
            next[currentBookId] = result.rating;
          } else {
            delete next[currentBookId];
          }

          return next;
        });
      } catch {
        // Book details remain usable if the personal rating is unavailable.
      }
    }

    void loadMyRating();

    return () => {
      active = false;
    };
  }, [userId, selectedBook?.id]);

  // Load the chat room and messages when the chat tab is opened.
  useEffect(() => {
    let active = true;

    setChatMessages([]);
    setChatRoomId(null);

    if (!selectedBook || openBook?.tab !== "chat") {
      return () => {
        active = false;
      };
    }

    const currentBookId = selectedBook.id;

    if (!userId) {
      setChatMessages(readerData.chats[currentBookId] ?? []);
      return () => {
        active = false;
      };
    }

    async function loadChat() {
      try {
        const roomResult = await apiRequest<{ room: ApiChatRoom }>({
          method: "GET",
          url: `/chat/books/${encodeURIComponent(currentBookId)}/room`,
        });

        if (!active) return;

        setChatRoomId(roomResult.room.id);

        const messageResult = await apiRequest<{
          messages: ApiChatMessage[];
        }>({
          method: "GET",
          url: `/chat/rooms/${encodeURIComponent(roomResult.room.id)}/messages`,
        });

        if (active) {
          setChatMessages(messageResult.messages);
        }
      } catch (error) {
        if (active) {
          setActionError(
            getApiErrorMessage(
              error,
              "The book discussion could not be loaded.",
            ),
          );
        }
      }
    }

    void loadChat();

    return () => {
      active = false;
    };
  }, [userId, selectedBook?.id, openBook?.tab]);

  function requireLogin() {
    return true;
  }

  async function saveDashboardProfile(name: string, bio: string) {
    if (!user) {
      setReaderData((current) => ({
        ...current,
        profile: { name, bio },
      }));
      return;
    }

    await updateProfile(name, bio);
  }

  // Save or remove a book favorite.
  // Guests save favorites locally; signed-in readers use the backend.
  async function toggleBookFavorite(bookId: string) {
    if (!user) {
      if (isLoading) return;

      setGuestFavoriteBookIds((current) =>
        current.includes(bookId)
          ? current.filter((id) => id !== bookId)
          : [...current, bookId],
      );

      return;
    }

    if (!hasCurrentUserData) return;

    setActionError("");

    try {
      const saved = favoriteBookIds.includes(bookId);

      await apiRequest({
        method: saved ? "DELETE" : "POST",
        url: `/favorites/${encodeURIComponent(bookId)}`,
      });

      setFavoriteBookIds((current) =>
        saved ? current.filter((id) => id !== bookId) : [...current, bookId],
      );
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "The favorite could not be updated."),
      );
    }
  }

  // Create a local community post.
  function createPost(body: string) {
    const text = body.trim();

    if (!text) return;
    if (!requireLogin()) return;

    const name = user?.name ?? "Reader";
    const handle = name.toLowerCase().replace(/[^a-z0-9]+/g, ".") || "reader";

    const newPost: CommunityPost = {
      id: `local-post-${Date.now()}`,
      author: name,
      handle: `@${handle}`,
      initials: name.slice(0, 1).toUpperCase(),
      body: text,
      time: "Just now",
      tone: "reader-note",
      likes: 0,
    };

    setReaderData((current) => ({
      ...current,
      posts: [newPost, ...current.posts],
    }));
  }

  // Like or unlike a local community post.
  function togglePostLike(postId: string) {
    if (!requireLogin()) return;

    setReaderData((current) => {
      const alreadyLiked = current.likedPostIds.includes(postId);

      return {
        ...current,
        likedPostIds: alreadyLiked
          ? current.likedPostIds.filter((id) => id !== postId)
          : [...current.likedPostIds, postId],
        posts: current.posts.map((post) =>
          post.id === postId
            ? {
                ...post,
                likes: Math.max(0, post.likes + (alreadyLiked ? -1 : 1)),
              }
            : post,
        ),
      };
    });
  }

  // Save or remove a local community post.
  function togglePostSave(postId: string) {
    if (!requireLogin()) return;

    setReaderData((current) => {
      const alreadySaved = current.savedPostIds.includes(postId);

      return {
        ...current,
        savedPostIds: alreadySaved
          ? current.savedPostIds.filter((id) => id !== postId)
          : [...current.savedPostIds, postId],
      };
    });
  }

  // Submit a new book to the backend.
  async function addBook(book: Book) {
    if (!user) {
      setReaderData((current) => ({
        ...current,
        books: [
          book,
          ...current.books.filter((item) => item.id !== book.id),
        ],
      }));
      return;
    }

    setActionError("");

    try {
      const result = await apiRequest<{ book: ApiBook }>({
        method: "POST",
        url: "/books",
        data: {
          title: book.title,
          author: book.author,
          publisher: book.publisher.trim() || null,
          publishedYear: book.publishedYear.trim()
            ? Number(book.publishedYear)
            : null,
          category: book.category,
          language: book.language || "English",
          description: book.description,
          ...(book.coverUrl?.trim() ? { coverUrl: book.coverUrl.trim() } : {}),
        },
      });

      const savedBook = toBook(result.book);

      setMyBooks((current) => [
        savedBook,
        ...current.filter((item) => item.id !== savedBook.id),
      ]);
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        "The book could not be submitted.",
      );

      setActionError(message);
      throw error;
    }
  }

  // Save a book rating.
  async function rateBook(bookId: string, value: number) {
    if (!requireLogin()) return;
    if (value < 1 || value > 5) return;

    if (!user) {
      setReaderData((current) => ({
        ...current,
        ratings: {
          ...current.ratings,
          [bookId]: value,
        },
        books: current.books.map((book) =>
          book.id === bookId
            ? { ...book, rating: value, ratingCount: Math.max(1, book.ratingCount) }
            : book
        ),
      }));
      return;
    }

    setActionError("");

    try {
      await apiRequest({
        method: "POST",
        url: `/ratings/${encodeURIComponent(bookId)}`,
        data: { value },
      });

      setRatings((current) => ({
        ...current,
        [bookId]: value,
      }));
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "Your rating could not be saved."),
      );

      throw error;
    }
  }

  // Send a message to the book discussion room.
  async function sendChatMessage(content: string) {
    if (!requireLogin()) return;
    if (!content.trim()) return;

    if (!user) {
      const bookId = selectedBook?.id;
      if (!bookId) return;

      const message: LocalChatMessage = {
        id: "local-chat-" + Date.now(),
        content: content.trim(),
        createdAt: new Date().toISOString(),
        user: {
          id: "local-reader",
          name: readerData.profile.name || "Reader",
        },
      };

      setReaderData((current) => ({
        ...current,
        chats: {
          ...current.chats,
          [bookId]: [...(current.chats[bookId] ?? []), message],
        },
      }));
      setChatMessages((current) => [...current, message]);
      return;
    }

    if (!chatRoomId) return;

    setActionError("");

    try {
      const result = await apiRequest<{ message: ApiChatMessage }>({
        method: "POST",
        url: `/chat/rooms/${encodeURIComponent(chatRoomId)}/messages`,
        data: { content: content.trim() },
      });

      setChatMessages((current) => [...current, result.message]);
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "Your message could not be sent."),
      );

      throw error;
    }
  }

  // Delete a message from the book discussion.
  async function deleteChatMessage(messageId: string) {
    if (!requireLogin()) return;

    if (!user) {
      const bookId = selectedBook?.id;
      if (!bookId) return;

      setReaderData((current) => ({
        ...current,
        chats: {
          ...current.chats,
          [bookId]: (current.chats[bookId] ?? []).filter(
            (message) => message.id !== messageId
          ),
        },
      }));
      setChatMessages((current) =>
        current.filter((message) => message.id !== messageId)
      );
      return;
    }

    setActionError("");

    try {
      await apiRequest({
        method: "DELETE",
        url: `/chat/messages/${encodeURIComponent(messageId)}`,
      });

      setChatMessages((current) =>
        current.filter((message) => message.id !== messageId),
      );
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "The message could not be deleted."),
      );

      throw error;
    }
  }

  const withShell = (content: ReactNode) => (
    <AppShell query={query} onQueryChange={setQuery}>
      {actionError && (
        <div className="form-error" role="alert">
          {actionError}
        </div>
      )}

      {content}
    </AppShell>
  );

  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />

        <Route
          path="/home"
          element={withShell(
            <HomePage
              books={publishedBooks}
              posts={posts}
              savedBookIds={visibleFavoriteBookIds}
              savedPostIds={savedPostIds}
              likedPostIds={likedPostIds}
              query={query}
              readerName={user?.name ?? readerData.profile.name}
              onToggleBook={(id) => void toggleBookFavorite(id)}
              onTogglePost={togglePostSave}
              onLikePost={togglePostLike}
              onOpenBook={(book, tab) => {
                if (tab === "chat" && !requireLogin()) return;

                setOpenBook({
                  id: book.id,
                  tab: tab ?? "details",
                });
              }}
              onCreatePost={createPost}
            />,
          )}
        />

        {/* Favorite is now public. Guest book favorites are stored locally. */}
        <Route
          path="/favorite"
          element={withShell(
            <FavoritePage
              books={books}
              posts={posts}
              savedBookIds={visibleFavoriteBookIds}
              savedPostIds={savedPostIds}
              likedPostIds={likedPostIds}
              query={query}
              onToggleBook={(id) => void toggleBookFavorite(id)}
              onTogglePost={togglePostSave}
              onLikePost={togglePostLike}
              onOpenBook={(book, tab) => {
                if (
                  !publishedBooks.some((published) => published.id === book.id) &&
                  !visibleMyBooks.some((owned) => owned.id === book.id)
                ) {
                  setActionError(
                    "This book is awaiting rights review and is not available to readers yet.",
                  );

                  return;
                }

                setOpenBook({
                  id: book.id,
                  tab: tab ?? "details",
                });
              }}
            />,
          )}
        />


        {/* Public dashboard: guest data stays in this browser. */}
        <Route
          path="/dashboard"
          element={withShell(
            <DashboardPage
              name={user?.name ?? readerData.profile.name}
              bio={user?.bio ?? readerData.profile.bio}
              books={visibleMyBooks}
              myBookIds={visibleMyBooks.map((book) => book.id)}
              savedBookIds={visibleFavoriteBookIds}
              ratings={visibleRatings}
              onUpdateProfile={saveDashboardProfile}
              onAddBook={addBook}
              onToggleBook={(id) => void toggleBookFavorite(id)}
              onOpenBook={(book, tab) => {
                setOpenBook({
                  id: book.id,
                  tab: tab ?? "details",
                });
              }}
            />
          )}
        />

        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>

      {selectedBook && openBook && (
        <BookDetailsDialog
          key={`${openBook.id}:${openBook.tab}`}
          book={selectedBook}
          initialTab={openBook.tab}
          personalRating={visibleRatings[selectedBook.id] ?? 0}
          readerName={user?.name ?? readerData.profile.name}
          currentUserId={user?.id ?? "local-reader"}
          messages={chatMessages}
          onClose={() => setOpenBook(null)}
          onRate={(value) => rateBook(selectedBook.id, value)}
          onSendMessage={sendChatMessage}
          onDeleteMessage={deleteChatMessage}
        />
      )}
    </>
  );
}

export default function App() {
  const [openBook, setOpenBook] = useState<OpenBook>(null);

  return (
    <BrowserRouter>
      <PublicAppContent openBook={openBook} setOpenBook={setOpenBook} />
    </BrowserRouter>
  );
}
