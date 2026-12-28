import { useRef, useState, type FormEvent, type ChangeEvent } from "react";

import { BookPlus, ImagePlus, X, FileText, Upload } from "lucide-react";

import { categories, type Book } from "../features/library/model";

import { getApiErrorMessage } from "../services/api";

type AddBookDialogProps = {
  onClose: () => void;
  onAdd: (book: Book, pdfFile: File | null) => Promise<void>;
};

const MAX_PDF_SIZE = 10 * 1024 * 1024;

const coverTones = ["lavender", "peach", "mint", "sky", "rose", "gold"];

export default function AddBookDialog({ onClose, onAdd }: AddBookDialogProps) {
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [publisher, setPublisher] = useState("");
  const [year, setYear] = useState("");
  const [category, setCategory] = useState("Fiction");
  const [language, setLanguage] = useState("English");
  const [description, setDescription] = useState("");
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
      setPdfFile(null);
      event.target.value = "";
      return;
    }

    if (file.size > MAX_PDF_SIZE) {
      setError("PDF file must not exceed 10 MB.");
      setPdfFile(null);
      event.target.value = "";
      return;
    }

    setError("");
    setPdfFile(file);
  }

  function removePdf() {
    setPdfFile(null);

    if (pdfInputRef.current) {
      pdfInputRef.current.value = "";
    }
  }

  async function publishBook(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    const trimmedTitle = title.trim();
    const trimmedAuthor = author.trim();
    const trimmedDescription = description.trim();

    if (!trimmedTitle || !trimmedAuthor || !trimmedDescription) {
      setError("Please complete all required fields.");
      return;
    }

    const publishedYear = year.trim() ? Number(year) : 0;

    if (
      year.trim() &&
      (!Number.isInteger(publishedYear) ||
        publishedYear < 0 ||
        publishedYear > 2200)
    ) {
      setError("Please enter a valid publication year.");
      return;
    }

    if (pdfFile && pdfFile.size > MAX_PDF_SIZE) {
      setError("PDF file must not exceed 10 MB.");
      return;
    }

    const book = {
      id: `reader-book-${Date.now()}`,
      title: trimmedTitle,
      author: trimmedAuthor,
      publisher: publisher.trim(),
      publishedYear: String(publishedYear),
      category,
      language: language.trim() || "English",
      description: trimmedDescription,
      coverTone: coverTones[Math.floor(Math.random() * coverTones.length)],
      ...(coverUrl.trim() ? { coverUrl: coverUrl.trim() } : {}),
      rating: 0,
      ratingCount: 0,
      owner: "You",
    } as Book;

    try {
      setIsSubmitting(true);

      await onAdd(book, pdfFile);

      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to add book. Please try again."));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
    >
      <section
        className="add-book-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-book-title"
      >
        <button
          type="button"
          className="dialog-close"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>

        <div className="add-book-intro">
          <span className="eyebrow">
            <BookPlus size={16} />
            ADD TO THE COMMON SHELF
          </span>

          <h2 id="add-book-title">Share a book</h2>

          <p>Add a book to the community and let other readers discover it.</p>
        </div>

        <form className="add-book-form" onSubmit={publishBook}>
          <div className="field-span-two">
            <label htmlFor="book-cover-url">
              <ImagePlus size={16} />
              ADD COVER
            </label>

            <input
              id="book-cover-url"
              className="text-input"
              type="url"
              placeholder="Paste an image URL · optional"
              value={coverUrl}
              onChange={(event) => setCoverUrl(event.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="field-span-two">
            <span className="pdf-upload-heading">
              <FileText size={16} />
              ADD BOOK
            </span>

            <input
              ref={pdfInputRef}
              id="book-pdf"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handlePdfChange}
              disabled={isSubmitting}
              style={{ display: "none" }}
            />

            <div className="pdf-upload">
              <div className="pdf-upload-icon">
                <FileText size={24} />
              </div>

              <div className="pdf-upload-content">
                <strong>{pdfFile ? pdfFile.name : "Choose a book PDF"}</strong>

                <span>
                  {pdfFile
                    ? `${(pdfFile.size / (1024 * 1024)).toFixed(2)} MB`
                    : "Select a PDF file from your computer · Maximum 10 MB"}
                </span>
              </div>

              <button
                type="button"
                className="pdf-upload-button"
                onClick={() => pdfInputRef.current?.click()}
                disabled={isSubmitting}
              >
                <Upload size={16} />
                {pdfFile ? "Change PDF" : "Choose PDF"}
              </button>
            </div>

            {pdfFile && (
              <button
                type="button"
                className="pdf-remove-button"
                onClick={removePdf}
                disabled={isSubmitting}
              >
                <X size={14} />
                Remove book
              </button>
            )}

            <p className="field-hint">
              PDF is optional. Maximum file size: 10 MB.
            </p>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="book-title">
                Book title <span>*</span>
              </label>

              <input
                id="book-title"
                className="text-input"
                type="text"
                placeholder="The name on the cover"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>

            <div className="form-field">
              <label htmlFor="book-author">
                Author <span>*</span>
              </label>

              <input
                id="book-author"
                className="text-input"
                type="text"
                placeholder="Who wrote it?"
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>

            <div className="form-field">
              <label htmlFor="book-publisher">Publisher</label>

              <input
                id="book-publisher"
                className="text-input"
                type="text"
                placeholder="Publishing house"
                value={publisher}
                onChange={(event) => setPublisher(event.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="form-field">
              <label htmlFor="book-year">Published year</label>

              <input
                id="book-year"
                className="text-input"
                type="number"
                min="0"
                max="2200"
                placeholder="e.g. 2022"
                value={year}
                onChange={(event) => setYear(event.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="form-field">
              <label htmlFor="book-category">Category</label>

              <select
                id="book-category"
                className="text-input"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                disabled={isSubmitting}
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="book-language">Language</label>

              <input
                id="book-language"
                className="text-input"
                type="text"
                placeholder="English"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="form-field field-span-two">
              <label htmlFor="book-description">
                Description <span>*</span>
              </label>

              <textarea
                id="book-description"
                className="description-input"
                placeholder="What would you like other readers to know?"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                required
                rows={4}
                disabled={isSubmitting}
              />
            </div>
          </div>

          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}

          <div className="add-book-actions">
            <button
              type="button"
              className="button button-light"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="button button-dark"
              disabled={isSubmitting}
            >
              <BookPlus size={17} />

              {isSubmitting ? "Publishing..." : "Share book"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}


