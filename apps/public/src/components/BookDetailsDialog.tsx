import { useEffect, useState, type FormEvent } from "react";
import {
  BookOpenText,
  Building2,
  CalendarDays,
  Languages,
  MessageCircle,
  Send,
  Star,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import type { Book } from "../features/library/model";
import BookCover from "./BookCover";
import { apiRequest, getApiErrorMessage } from "../services/api";

type ChatMessage = {
  id: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
  };
};

type BookDetailsDialogProps = {
  book: Book;
  initialTab: "details" | "chat";
  personalRating: number;
  readerName: string;
  currentUserId: string;
  messages: ChatMessage[];
  onClose: () => void;
  onRate: (rating: number) => Promise<void>;
  onSendMessage: (content: string) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
};

function formatMessageTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

export default function BookDetailsDialog({
  book,
  initialTab,
  personalRating,
  readerName,
  currentUserId,
  messages,
  onClose,
  onRate,
  onSendMessage,
  onDeleteMessage,
}: BookDetailsDialogProps) {
  const [tab, setTab] = useState<"details" | "chat">(initialTab);
  const [draft, setDraft] = useState("");
  const [averageRating, setAverageRating] = useState(book.rating);
  const [ratingCount, setRatingCount] = useState(book.ratingCount);
  const [isSending, setIsSending] = useState(false);
  const [isRating, setIsRating] = useState(false);
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(
    null,
  );
  const [error, setError] = useState("");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let active = true;

    async function loadRatingSummary() {
      try {
        const result = await apiRequest<{
          average: number;
          count: number;
        }>({
          method: "GET",
          url: `/ratings/${encodeURIComponent(book.id)}`,
        });

        if (!active) return;

        setAverageRating(result.average);
        setRatingCount(result.count);
      } catch {
        // Keep the rating values already available on the book.
      }
    }

    void loadRatingSummary();

    return () => {
      active = false;
    };
  }, [book.id]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  async function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const content = draft.trim();

    if (!content || isSending) return;

    setError("");
    setIsSending(true);

    try {
      await onSendMessage(content);
      setDraft("");
    } catch (sendError) {
      setError(
        getApiErrorMessage(
          sendError,
          "Your message could not be sent. Please try again.",
        ),
      );
    } finally {
      setIsSending(false);
    }
  }

  async function handleRating(value: number) {
    if (isRating || value < 1 || value > 5) return;

    setError("");
    setIsRating(true);

    try {
      await onRate(value);

      setAverageRating((currentAverage) => {
        if (personalRating > 0 && ratingCount > 0) {
          return (
            (currentAverage * ratingCount - personalRating + value) /
            ratingCount
          );
        }

        return (currentAverage * ratingCount + value) / (ratingCount + 1);
      });

      if (personalRating === 0) {
        setRatingCount((currentCount) => currentCount + 1);
      }
    } catch (ratingError) {
      setError(
        getApiErrorMessage(
          ratingError,
          "Your rating could not be saved. Please try again.",
        ),
      );
    } finally {
      setIsRating(false);
    }
  }

  async function handleDeleteMessage(messageId: string) {
    if (deletingMessageId) return;

    setError("");
    setDeletingMessageId(messageId);

    try {
      await onDeleteMessage(messageId);
    } catch (deleteError) {
      setError(
        getApiErrorMessage(
          deleteError,
          "The message could not be deleted. Please try again.",
        ),
      );
    } finally {
      setDeletingMessageId(null);
    }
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
        className="book-details-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={`Book details: ${book.title}`}
      >
        <button
          className="dialog-close"
          onClick={onClose}
          type="button"
          aria-label="Close book details"
        >
          <X size={19} />
        </button>

        <div className="book-details-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "details"}
            className={tab === "details" ? "active" : ""}
            onClick={() => {
              setTab("details");
              setError("");
            }}
          >
            <BookOpenText size={16} />
            Details
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === "chat"}
            className={tab === "chat" ? "active" : ""}
            onClick={() => {
              setTab("chat");
              setError("");
            }}
          >
            <MessageCircle size={16} />
            Discussion
          </button>
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        {tab === "details" ? (
          <div className="book-details-content">
            <div className="book-details-cover">
              <BookCover book={book} />
            </div>

            <div className="book-details-info">
              <span className="eyebrow">{book.category}</span>

              <h2>{book.title}</h2>

              <p className="book-details-author">by {book.author}</p>

              <p className="book-details-description">{book.description}</p>

              <div className="book-details-facts">
                <div>
                  <Building2 size={16} />
                  <span>{book.publisher || "Publisher not provided"}</span>
                </div>

                <div>
                  <CalendarDays size={16} />
                  <span>{book.publishedYear || "Year not provided"}</span>
                </div>

                <div>
                  <Languages size={16} />
                  <span>{book.language || "Language not provided"}</span>
                </div>

                <div>
                  <Tag size={16} />
                  <span>{book.category}</span>
                </div>
              </div>

              <div className="book-rating-section">
                <div className="book-rating-summary">
                  <Star size={19} />
                  <strong>{averageRating.toFixed(1)}</strong>
                  <span>
                    / 5 · {ratingCount}{" "}
                    {ratingCount === 1 ? "rating" : "ratings"}
                  </span>
                </div>

                <p>Your rating</p>

                <div
                  className="book-rating-buttons"
                  role="group"
                  aria-label="Rate this book from one to five stars"
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      aria-label={`Rate ${value} out of 5`}
                      aria-pressed={personalRating === value}
                      disabled={isRating || !currentUserId}
                      className={personalRating >= value ? "selected" : ""}
                      onClick={() => void handleRating(value)}
                    >
                      <Star
                        size={20}
                        fill={personalRating >= value ? "currentColor" : "none"}
                      />
                    </button>
                  ))}
                </div>

                {!currentUserId && <small>Sign in to rate this book.</small>}

                {currentUserId && personalRating > 0 && (
                  <small>You rated this book {personalRating} out of 5.</small>
                )}
              </div>

              <div className="book-details-owner">
                Shared by <strong>{book.owner}</strong>
              </div>
            </div>
          </div>
        ) : (
          <div className="book-chat-content">
            <div className="book-chat-heading">
              <span className="eyebrow">READERS' DISCUSSION</span>
              <h2>{book.title}</h2>
              <p>Share your thoughts about this book with other readers.</p>
            </div>

            <div className="book-chat-messages">
              {messages.length > 0 ? (
                messages.map((message) => {
                  const isOwnMessage = message.user.id === currentUserId;

                  return (
                    <article
                      className={`book-chat-message ${
                        isOwnMessage ? "own-message" : ""
                      }`}
                      key={message.id}
                    >
                      <div className="book-chat-message-avatar">
                        {message.user.name.slice(0, 1).toUpperCase()}
                      </div>

                      <div className="book-chat-message-body">
                        <div className="book-chat-message-meta">
                          <strong>{message.user.name}</strong>
                          <time dateTime={message.createdAt}>
                            {formatMessageTime(message.createdAt)}
                          </time>
                        </div>

                        <p>{message.content}</p>
                      </div>

                      {isOwnMessage && (
                        <button
                          type="button"
                          className="book-chat-delete"
                          aria-label="Delete your message"
                          disabled={deletingMessageId === message.id}
                          onClick={() => void handleDeleteMessage(message.id)}
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </article>
                  );
                })
              ) : (
                <div className="book-chat-empty">
                  <MessageCircle size={25} />
                  <h3>Start the conversation.</h3>
                  <p>
                    There are no messages here yet. Share the first thought
                    about this book.
                  </p>
                </div>
              )}
            </div>

            {currentUserId ? (
              <form
                className="book-chat-form"
                onSubmit={(event) => void submitMessage(event)}
              >
                <label className="sr-only" htmlFor="book-chat-draft">
                  Write a message
                </label>

                <textarea
                  id="book-chat-draft"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder={`Share your thoughts, ${readerName}...`}
                  rows={2}
                  maxLength={5000}
                  disabled={isSending}
                />

                <button
                  className="button button-dark"
                  type="submit"
                  disabled={!draft.trim() || isSending}
                >
                  <Send size={15} />
                  {isSending ? "Sending..." : "Send"}
                </button>
              </form>
            ) : (
              <p className="book-chat-sign-in">
                Sign in to join this discussion.
              </p>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
