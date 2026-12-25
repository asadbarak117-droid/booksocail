import { useState, type FormEvent } from "react";
import { BookPlus, ImagePlus, X } from "lucide-react";
import { categories, type Book } from "../features/library/model";

type AddBookDialogProps = {
  onClose: () => void;
  onAdd: (book: Book) => void;
};

const coverTones = [
  "garden",
  "midnight",
  "noticing",
  "citrus",
  "pachinko",
  "winter",
];

export default function AddBookDialog({ onClose, onAdd }: AddBookDialogProps) {
  const [coverUrl, setCoverUrl] = useState("");

  function publishBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    const title = String(form.get("title") ?? "").trim();
    const author = String(form.get("author") ?? "").trim();
    const publisher = String(form.get("publisher") ?? "").trim();
    const year = String(form.get("year") ?? "").trim();
    const category = String(form.get("category") ?? "Fiction");
    const language = String(form.get("language") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const validCoverUrl = coverUrl.trim();

    if (!title || !author || !description) return;

    onAdd({
      id: `reader-book-${Date.now()}`,
      title,
      author,
      publisher,
      publishedYear: year,
      category,
      language: language || "English",
      description,
      coverTone:
        coverTones[Math.floor(Math.random() * coverTones.length)] ?? "garden",
      ...(validCoverUrl ? { coverUrl: validCoverUrl } : {}),
      rating: 0,
      ratingCount: 0,
      owner: "You",
    });
  }

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="add-book-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-book-title"
      >
        <button
          className="dialog-close"
          onClick={onClose}
          aria-label="Close add book form"
        >
          <X size={19} />
        </button>

        <span className="eyebrow">ADD TO THE COMMON SHELF</span>
        <h2 id="add-book-title">Share a book.</h2>
        <p className="add-book-intro">
          A few details help the right reader find it.
        </p>

        <form className="add-book-form" onSubmit={publishBook}>
          <label className="cover-upload" htmlFor="book-cover-url">
            {coverUrl.trim() ? (
              <img
                src={coverUrl.trim()}
                alt="Book cover preview"
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
              />
            ) : (
              <span className="cover-upload-placeholder">
                <ImagePlus size={22} />
                <small>ADD COVER</small>
              </span>
            )}

            <span className="cover-upload-copy">
              <strong>
                {coverUrl.trim()
                  ? "Cover image preview"
                  : "Add a cover image URL"}
              </strong>
              <small>Paste an image URL · optional</small>
            </span>

            <input
              id="book-cover-url"
              type="url"
              value={coverUrl}
              onChange={(event) => setCoverUrl(event.target.value)}
              placeholder="https://example.com/book-cover.jpg"
            />
          </label>

          <div className="form-grid">
            <label className="field-span-two">
              <span>
                Book title <i>*</i>
              </span>
              <input
                className="text-input"
                name="title"
                required
                maxLength={120}
                placeholder="The name on the cover"
              />
            </label>

            <label className="field-span-two">
              <span>
                Author <i>*</i>
              </span>
              <input
                className="text-input"
                name="author"
                required
                maxLength={100}
                placeholder="Who wrote it?"
              />
            </label>

            <label>
              <span>Publisher</span>
              <input
                className="text-input"
                name="publisher"
                maxLength={100}
                placeholder="Publishing house"
              />
            </label>

            <label>
              <span>Year published</span>
              <input
                className="text-input"
                name="year"
                type="number"
                min="0"
                max="2200"
                step="1"
                placeholder="e.g. 2022"
              />
            </label>

            <label>
              <span>Category</span>
              <select
                className="text-input"
                name="category"
                defaultValue="Fiction"
              >
                {categories
                  .filter((item) => item !== "All books")
                  .map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                <option>Other</option>
              </select>
            </label>

            <label>
              <span>Language</span>
              <input
                className="text-input"
                name="language"
                defaultValue="English"
                maxLength={40}
              />
            </label>

            <label className="field-span-two">
              <span>
                Description <i>*</i>
              </span>
              <textarea
                className="text-input description-input"
                name="description"
                required
                maxLength={700}
                rows={3}
                placeholder="What would you like other readers to know?"
              />
            </label>
          </div>

          <div className="form-submit-row">
            <span>
              <i>*</i> Required fields
            </span>
            <button className="button button-dark" type="submit">
              <BookPlus size={16} />
              Share this book
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
