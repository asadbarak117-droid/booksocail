import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  BookPlus,
  Check,
  CircleUserRound,
  Edit3,
  LibraryBig,
  Sparkles,
} from "lucide-react";
import AddBookDialog from "../components/AddBookDialog";
import BookCard from "../components/BookCard";
import type { Book } from "../features/library/model";
import { getApiErrorMessage } from "../services/api";

type DashboardPageProps = {
  name: string;
  bio: string;
  books: Book[];
  myBookIds: string[];
  savedBookIds: string[];
  ratings: Record<string, number>;
  onUpdateProfile: (name: string, bio: string) => Promise<void>;
  onAddBook: (book: Book, pdfFile: File | null) => Promise<void>;
  onToggleBook: (id: string) => void;
  onOpenBook: (book: Book, tab?: "details" | "chat") => void;
};

export default function DashboardPage(props: DashboardPageProps) {
  const [editing, setEditing] = useState(false);
  const [showAddBook, setShowAddBook] = useState(false);
  const [draftName, setDraftName] = useState(props.name);
  const [draftBio, setDraftBio] = useState(props.bio);
  const [profileError, setProfileError] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const publishedBooks = useMemo(
    () => props.books.filter((book) => props.myBookIds.includes(book.id)),
    [props.books, props.myBookIds],
  );

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError("");
    setIsSavingProfile(true);

    try {
      await props.onUpdateProfile(
        draftName.trim() || "Reader",
        draftBio.trim(),
      );
      setEditing(false);
    } catch (error) {
      setProfileError(
        getApiErrorMessage(
          error,
          "Your profile could not be updated. Please try again.",
        ),
      );
    } finally {
      setIsSavingProfile(false);
    }
  }

  async function handleAddBook(book: Book, pdfFile: File | null) {
    await props.onAddBook(book, pdfFile);
    setShowAddBook(false);
  }

  return (
    <div className="inner-page dashboard-page">
      <div className="page-intro-row dashboard-intro">
        <div>
          <span className="eyebrow">YOUR CORNER OF THE LIBRARY</span>
          <h1>
            A shelf that’s <em>yours.</em>
          </h1>
          <p>Keep your reader profile and shared books in one cozy place.</p>
        </div>
        <span className="page-intro-mark">
          <CircleUserRound size={27} />
        </span>
      </div>

      <section className="profile-card">
        <div className="profile-card-art" aria-hidden="true">
          <span>✳</span>
          <span>✳</span>
          <span>✳</span>
          <div className="profile-arc" />
        </div>

        <div className="profile-main">
          <div className="profile-avatar">
            {props.name.slice(0, 1).toUpperCase()}
          </div>

          {editing ? (
            <form
              className="profile-edit-form"
              onSubmit={(event) => void saveProfile(event)}
            >
              <label>
                <span>Display name</span>
                <input
                  className="text-input"
                  maxLength={48}
                  value={draftName}
                  onChange={(event) => setDraftName(event.target.value)}
                />
              </label>

              <label>
                <span>Your reader note</span>
                <input
                  className="text-input"
                  maxLength={120}
                  value={draftBio}
                  onChange={(event) => setDraftBio(event.target.value)}
                  placeholder="A line about what you love to read"
                />
              </label>

              {profileError && (
                <p className="form-error profile-save-error" role="alert">
                  {profileError}
                </p>
              )}

              <div className="profile-edit-actions">
                <button
                  className="text-button"
                  type="button"
                  onClick={() => setEditing(false)}
                  disabled={isSavingProfile}
                >
                  Cancel
                </button>

                <button
                  className="button button-dark button-small"
                  type="submit"
                  disabled={isSavingProfile}
                >
                  {isSavingProfile ? (
                    "Saving..."
                  ) : (
                    <>
                      <Check size={14} /> Save profile
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="profile-copy">
              <span className="eyebrow">BOOKSCIAL READER</span>
              <h2>{props.name}</h2>
              <p>
                {props.bio ||
                  "Here for the stories, and the people who love them."}
              </p>
              <span className="profile-member-note">
                A READER IN GOOD COMPANY
              </span>
            </div>
          )}

          {!editing && (
            <button
              className="button button-outline profile-edit-button"
              onClick={() => {
                setDraftName(props.name);
                setDraftBio(props.bio);
                setEditing(true);
              }}
              type="button"
            >
              <Edit3 size={15} /> Edit profile
            </button>
          )}
        </div>

        <div className="profile-stats">
          <div>
            <strong>{publishedBooks.length.toString().padStart(2, "0")}</strong>
            <span>BOOKS SHARED</span>
          </div>
          <div>
            <strong>
              {props.savedBookIds.length.toString().padStart(2, "0")}
            </strong>
            <span>BOOKS KEPT</span>
          </div>
          <div>
            <strong>
              {Object.keys(props.ratings).length.toString().padStart(2, "0")}
            </strong>
            <span>RATINGS LEFT</span>
          </div>
        </div>
      </section>

      <section className="dashboard-library-section">
        <div className="section-heading-row dashboard-books-heading">
          <div>
            <span className="eyebrow">YOUR CONTRIBUTION</span>
            <h2>
              Books you’ve <em>shared.</em>
            </h2>
          </div>

          <button
            className="button button-dark"
            onClick={() => setShowAddBook(true)}
            type="button"
          >
            <BookPlus size={16} /> Add a book
          </button>
        </div>

        {publishedBooks.length > 0 ? (
          <div className="book-grid dashboard-book-grid">
            {publishedBooks.map((book, index) => (
              <div
                className={`book-grid-item book-grid-item-${index % 3}`}
                key={book.id}
              >
                <BookCard
                  book={book}
                  saved={props.savedBookIds.includes(book.id)}
                  onToggleFavorite={props.onToggleBook}
                  onOpen={props.onOpenBook}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="dashboard-empty-state">
            <span className="dashboard-empty-illustration">
              <LibraryBig size={28} />
              <span>✳</span>
            </span>

            <div>
              <span className="eyebrow">THE SHELF IS YOURS TO FILL</span>
              <h3>Pass a good book along.</h3>
              <p>
                Add a book you love and help another reader find their next
                favorite.
              </p>
            </div>

            <button
              className="button button-outline"
              onClick={() => setShowAddBook(true)}
              type="button"
            >
              <BookPlus size={15} /> Share your first book
            </button>
          </div>
        )}
      </section>

      <section className="dashboard-note">
        <Sparkles size={17} />
        <p>Every shared story makes the library a little bigger.</p>
        <span>THANKS FOR BEING HERE</span>
        <ArrowUpRight size={16} />
      </section>

      {showAddBook && (
        <AddBookDialog
          onClose={() => setShowAddBook(false)}
          onAdd={handleAddBook}
        />
      )}
    </div>
  );
}
