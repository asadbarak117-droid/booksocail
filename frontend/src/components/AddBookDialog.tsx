import { useState, type FormEvent, type ChangeEvent } from "react";
import { BookPlus, ImagePlus, X, FileText, Upload } from "lucide-react";
import { categories, type Book } from "../features/library/model";
import { getApiErrorMessage } from "../services/api";

type AddBookDialogProps = {
  onClose: () => void;
  onAdd: (book: Book, pdfFile: File | null) => Promise<void>;
};

const coverTones = [
  "garden",
  "midnight",
  "noticing",
  "citrus",
  "pachinko",
  "winter",
];

const MAX_PDF_SIZE = 10 * 1024 * 1024;

export default function AddBookDialog({ onClose, onAdd }: AddBookDialogProps) {
  const [coverUrl, setCoverUrl] = useState("");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  function handlePdfChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setError("Please select a valid PDF file.");
      event.target.value = "";
      setPdfFile(null);
      return;
    }

    if (file.size > MAX_PDF_SIZE) {
      setError("PDF file must not exceed 10 MB.");
      event.target.value = "";
      setPdfFile(null);
      return;
    }

    setError("");
    setPdfFile(file);
  }

  async function publishBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");

    const form = new FormData(event.currentTarget);

    const title = String(form.get("title") ?? "").trim();
    const author = String(form.get("author") ?? "").trim();
    const publisher = String(form.get("publisher") ?? "").trim();
    const year = String(form.get("year") ?? "").trim();
    const category = String(form.get("category") ?? "Fiction");
    const language = String(form.get("language") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    const validCoverUrl = coverUrl.trim();

    if (!title || !author || !description) {
      setError("Please complete all required fields.");
      return;
    }

    if (
      year &&
      (!Number.isInteger(Number(year)) ||
        Number(year) < 0 ||
        Number(year) > 2200)
    ) {
      setError("Please enter a valid publication year.");
      return;
    }

    const book: Book = {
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
    };

    setIsSubmitting(true);

    try {
      await onAdd(book, pdfFile);
    } catch (submissionError) {
      setError(
        getApiErrorMessage(
          submissionError,
          "The book could not be added. Please try again.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="dialog-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose();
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
          disabled={isSubmitting}
          type="button"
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

          {/* PDF Upload */}
          <div className="field-span-two">
            <span className="pdf-upload-heading">
              ADD BOOK PDF
              <small>Optional · PDF only · Maximum 10 MB</small>
            </span>

            <label
              className="pdf-upload"
              htmlFor="book-pdf"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "14px",
                border: "1px dashed var(--border-color, #cbd5e1)",
                borderRadius: "12px",
                cursor: "pointer",
                marginTop: "8px",
              }}
            >
              <Upload size={20} />
              <span>
                <strong>{pdfFile ? pdfFile.name : "Choose a PDF file"}</strong>
                <small style={{ display: "block", opacity: 0.7 }}>
                  {pdfFile
                    ? `${(pdfFile.size / (1024 * 1024)).toFixed(2)} MB`
                    : "Click to browse your computer"}
                </small>
              </span>

              <input
                id="book-pdf"
                type="file"
                accept=".pdf,application/pdf"
                onChange={handlePdfChange}
                disabled={isSubmitting}
                hidden
              />

              {pdfFile && <FileText size={22} />}
            </label>

            {pdfFile && (
              <button
                type="button"
                onClick={() => {
                  setPdfFile(null);
                  const input = document.getElementById(
                    "book-pdf",
                  ) as HTMLInputElement | null;
                  if (input) input.value = "";
                }}
                disabled={isSubmitting}
                style={{
                  marginTop: "8px",
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                }}
              >
                <X size={15} />
                Remove PDF
              </button>
            )}
          </div>

          <div className="form-grid">
            <label className="field-span-two">
              <span>
                Book title <i>*</i>
              </span>
              <input
                className="text-input"
                name="title"
                required
                maxLength={255}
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
                maxLength={160}
                placeholder="Who wrote it?"
              />
            </label>

            <label>
              <span>Publisher</span>
              <input
                className="text-input"
                name="publisher"
                maxLength={160}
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
                maxLength={80}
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
                maxLength={20000}
                rows={3}
                placeholder="What would you like other readers to know?"
              />
            </label>
          </div>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <div className="form-submit-row">
            <span>
              <i>*</i> Required fields
            </span>
            <button
              className="button button-dark"
              type="submit"
              disabled={isSubmitting}
            >
              <BookPlus size={16} />
              {isSubmitting ? "Sharing..." : "Share this book"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
