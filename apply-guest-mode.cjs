const fs = require("fs");
const path = require("path");

const files = {
  app: "apps/public/src/app/App.tsx",
  storage: "apps/public/src/lib/reader-storage.ts",
  dashboard: "apps/public/src/pages/DashboardPage.tsx"
};

function read(file) {
  const raw = fs.readFileSync(file, "utf8");
  return {
    text: raw.replace(/\r\n/g, "\n"),
    eol: raw.includes("\r\n") ? "\r\n" : "\n"
  };
}

function replaceOnce(source, oldText, newText, label) {
  const first = source.indexOf(oldText);
  if (first < 0 || source.indexOf(oldText, first + oldText.length) >= 0) {
    throw new Error("Safe replacement failed: " + label);
  }
  return source.slice(0, first) + newText + source.slice(first + oldText.length);
}

const data = {};
for (const [key, file] of Object.entries(files)) {
  if (!fs.existsSync(file)) throw new Error("Missing file: " + file);
  data[key] = read(file);
}

let app = data.app.text;
let storage = data.storage.text;
let dashboard = data.dashboard.text;

/* Remove login page imports and navigation hooks. */
app = replaceOnce(app,
`  useLocation,
  useNavigate,
`,
"",
"router hooks");

app = replaceOnce(app,
`  type UserProfile,
`,
"",
"UserProfile import");

app = replaceOnce(app,
`import LoginPage from "@bookscial/ui/LoginPage";
`,
"",
"LoginPage import");

app = replaceOnce(app,
`  type LocalReaderData,
`,
`  type LocalReaderData,
  type LocalChatMessage,
`,
"local chat type");

/* Remove the login protection component. */
const guardPattern = /function LoginRequired\([\s\S]*?\n}\n\n(?=function PublicAppContent)/;
if (!guardPattern.test(app)) throw new Error("LoginRequired component not found.");
app = app.replace(guardPattern, "");

/* Remove login navigation hooks. */
app = replaceOnce(app,
`  const navigate = useNavigate();
  const location = useLocation();
`,
"",
"navigation hooks");

/* Make dashboard books available to guests. */
app = replaceOnce(app,
`  const visibleMyBooks = useMemo(
    () => (hasCurrentUserData ? myBooks : []),
    [hasCurrentUserData, myBooks],
  );
`,
`  const visibleMyBooks = useMemo(
    () => user
      ? (hasCurrentUserData ? myBooks : [])
      : readerData.books,
    [user, hasCurrentUserData, myBooks, readerData.books],
  );
`,
"guest dashboard books");

app = replaceOnce(app,
`  const visibleRatings = hasCurrentUserData ? ratings : {};
`,
`  const visibleRatings = user
    ? (hasCurrentUserData ? ratings : {})
    : readerData.ratings;
`,
"guest ratings");

/* Replace login requirement with local guest profile support. */
app = replaceOnce(app,
`  function requireLogin() {
    if (user) return true;

    navigate("/login", { state: { from: location } });
    return false;
  }
`,
`  function requireLogin() {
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
`,
"guest profile");

/* Allow guest chat and load its local messages. */
app = replaceOnce(app,
`    if (!userId || !selectedBook || openBook?.tab !== "chat") {
      return () => {
        active = false;
      };
    }

    const currentBookId = selectedBook.id;

    async function loadChat() {
`,
`    if (!selectedBook || openBook?.tab !== "chat") {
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
`,
"guest chat loading");

/* Save guest-created books in local browser storage. */
app = replaceOnce(app,
`  async function addBook(book: Book) {
    if (!requireLogin()) {
      throw new Error("Please sign in before sharing a book.");
    }

    setActionError("");
`,
`  async function addBook(book: Book) {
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
`,
"guest book creation");

/* Save guest ratings locally. */
app = replaceOnce(app,
`  async function rateBook(bookId: string, value: number) {
    if (!requireLogin()) return;
    if (value < 1 || value > 5) return;

    setActionError("");
`,
`  async function rateBook(bookId: string, value: number) {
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
`,
"guest ratings save");

/* Save guest discussion messages locally. */
app = replaceOnce(app,
`  async function sendChatMessage(content: string) {
    if (!requireLogin()) return;
    if (!chatRoomId || !content.trim()) return;

    setActionError("");
`,
`  async function sendChatMessage(content: string) {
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
`,
"guest chat sending");

app = replaceOnce(app,
`  async function deleteChatMessage(messageId: string) {
    if (!requireLogin()) return;

    setActionError("");
`,
`  async function deleteChatMessage(messageId: string) {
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
`,
"guest chat deletion");

/* Remove public login and registration routes. */
app = replaceOnce(app,
`        <Route path="/login" element={<LoginPage mode="login" />} />

        <Route path="/register" element={<LoginPage mode="register" />} />

`,
"",
"login and registration routes");

/* Allow guest-owned books to open from Favorites. */
app = replaceOnce(app,
`                  !publishedBooks.some((published) => published.id === book.id)
`,
`                  !publishedBooks.some((published) => published.id === book.id) &&
                  !visibleMyBooks.some((owned) => owned.id === book.id)
`,
"guest favorite book access");

/* Replace the protected dashboard route with a public dashboard. */
const routeStart = app.indexOf("        {/* Dashboard remains private. */}");
const routeEnd = app.indexOf(
  '        <Route path="*" element={<Navigate to="/home" replace />} />',
  routeStart
);

if (routeStart < 0 || routeEnd < 0) {
  throw new Error("Dashboard route could not be located safely.");
}

const publicDashboard = `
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

`;

app = app.slice(0, routeStart) + publicDashboard + app.slice(routeEnd);

/* Give guests a local identity for rating and discussion controls. */
app = replaceOnce(app,
`          personalRating={ratings[selectedBook.id] ?? 0}
`,
`          personalRating={visibleRatings[selectedBook.id] ?? 0}
`,
"guest personal rating");

app = app.replaceAll(
`          readerName={user?.name ?? "Reader"}
`,
`          readerName={user?.name ?? readerData.profile.name}
`);

app = replaceOnce(app,
`          currentUserId={user?.id ?? ""}
`,
`          currentUserId={user?.id ?? "local-reader"}
`,
"guest identity");

/* Confirm login screens were removed before writing. */
if (
  app.includes('path="/login"') ||
  app.includes('path="/register"') ||
  app.includes("LoginPage") ||
  app.includes("LoginRequired") ||
  app.includes("navigate(")
) {
  throw new Error("Login references remain. No source files have been written.");
}

/* Allow all five rating values in local storage. */
storage = replaceOnce(storage, "entry[1] <= 3", "entry[1] <= 5", "five-star guest ratings");

/* Fix the extra character in DashboardPage if present. */
dashboard = dashboard.replace("</div>>", "</div>");

/* Back up current files before writing any changes. */
const backupDir = path.join(
  process.env.USERPROFILE,
  "booksocail-public-guest-backups-" + new Date().toISOString().replace(/[:.]/g, "-")
);

fs.mkdirSync(backupDir, { recursive: true });

for (const [key, file] of Object.entries(files)) {
  fs.copyFileSync(file, path.join(backupDir, key + ".bak"));
}

/* Write updated files, preserving each file's line-ending style. */
for (const [key, file] of Object.entries(files)) {
  const text = {
    app,
    storage,
    dashboard
  }[key];

  fs.writeFileSync(file, text.replace(/\n/g, data[key].eol), "utf8");
}

console.log("PUBLIC GUEST MODE PATCH SUCCESS");
console.log("Dashboard is public.");
console.log("Login and Register routes are removed from the public app.");
console.log("Guest profile, books, favorites, ratings and chats use browser storage.");
console.log("Admin and backend authentication files were not modified.");
console.log("Backup folder: " + backupDir);