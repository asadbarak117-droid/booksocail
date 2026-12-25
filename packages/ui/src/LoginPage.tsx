import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  Eye,
  EyeOff,
  Leaf,
  Sparkles,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getApiErrorMessage, useAuth } from "@bookscial/auth-client";

type LoginPageProps = { mode: "login" | "register"; adminAccess?: boolean };

export default function LoginPage({
  mode,
  adminAccess = false,
}: LoginPageProps) {
  const isRegistration = mode === "register";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (isRegistration) {
      if (!name.trim()) {
        setError("Please enter your name.");
        return;
      }
      if (password.length < 10 || password.length > 72) {
        setError("Your password must be between 10 and 72 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Your passwords do not match.");
        return;
      }
    }

    setIsSubmitting(true);

    try {
      if (isRegistration) {
        await register({ name: name.trim(), email: email.trim(), password });
      } else {
        await login({ email: email.trim(), password });
      }

      const from = (
        location.state as {
          from?: { pathname?: string; search?: string; hash?: string };
        } | null
      )?.from;

      const destination =
        from?.pathname?.startsWith("/") && !from.pathname.startsWith("//")
          ? `${from.pathname}${from.search ?? ""}${from.hash ?? ""}`
          : adminAccess
            ? "/"
            : "/home";

      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          isRegistration
            ? "We could not create your account. Please try again."
            : "We could not sign you in. Please try again.",
        ),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main
      className={adminAccess ? "login-page admin-login-page" : "login-page"}
    >
      {!adminAccess && (
        <section className="login-story" aria-label="Welcome to BOOKSCIAL">
          <div className="login-story-top">
            <span className="story-mark">
              <BookOpen size={20} />
            </span>
            <span>BOOKSCIAL</span>
          </div>

          <div className="story-copy">
            <span className="eyebrow eyebrow-light">
              <Sparkles size={13} /> A SOCIAL DIGITAL LIBRARY
            </span>
            <h1>
              There’s room
              <br />
              for one more
              <br />
              <em>good book.</em>
            </h1>
            <p>Find your people between the pages.</p>
          </div>

          <div className="login-still-life" aria-hidden="true">
            <div className="still-life-sun" />
            <div className="still-life-window">
              <span />
              <span />
              <span />
              <span />
            </div>
            <div className="still-life-book still-life-book-one" />
            <div className="still-life-book still-life-book-two" />
            <div className="still-life-book still-life-book-three" />
            <div className="still-life-vase">
              <Leaf size={42} />
            </div>
            <div className="still-life-table" />
            <span className="still-life-note">SLOW MORNINGS · OPEN BOOKS</span>
          </div>

          <div className="story-footer">
            <span>Read. Share. Discuss. Connect.</span>
            <span>EST. FOR THE LOVE OF STORIES</span>
          </div>
        </section>
      )}

      <section className="login-panel">
        <div className="login-panel-inner">
          {!adminAccess && (
            <div className="login-mobile-brand">
              <BookOpen size={19} /> BOOKSCIAL
            </div>
          )}

          <span className="eyebrow">
            {adminAccess
              ? "SECURE ADMINISTRATOR LOGIN"
              : isRegistration
                ? "JOIN THE READER COMMON"
                : "WELCOME BACK"}
          </span>

          <h2>
            {adminAccess ? (
              <>
                Administrator
                <br />
                sign in.
              </>
            ) : isRegistration ? (
              <>
                Your story
                <br />
                starts here.
              </>
            ) : (
              <>
                Your next chapter
                <br />
                starts here.
              </>
            )}
          </h2>

          <p className="login-intro">
            {adminAccess
              ? "Sign in to access the administration dashboard."
              : isRegistration
                ? "Create a reader account and find your place in the library."
                : "Sign in to pick up where your reading life left off."}
          </p>

          <form
            className="login-form"
            onSubmit={(event) => void handleSubmit(event)}
            aria-busy={isSubmitting}
          >
            {isRegistration && (
              <>
                <label className="form-label" htmlFor="register-name">
                  Your name
                </label>
                <input
                  id="register-name"
                  className="text-input"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  required
                  placeholder="How readers will know you"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </>
            )}

            <label className="form-label" htmlFor="auth-email">
              Email address
            </label>
            <input
              id="auth-email"
              className="text-input"
              type="email"
              autoComplete="email"
              maxLength={191}
              required
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />

            <div className="password-label-row">
              <label className="form-label" htmlFor="auth-password">
                Password
              </label>
              {!isRegistration && !adminAccess && (
                <button className="text-button" type="button">
                  Forgot password?
                </button>
              )}
            </div>

            <div className="password-input-wrap">
              <input
                id="auth-password"
                className="text-input"
                type={showPassword ? "text" : "password"}
                autoComplete={
                  isRegistration ? "new-password" : "current-password"
                }
                minLength={isRegistration ? 10 : undefined}
                maxLength={72}
                required
                placeholder={
                  isRegistration
                    ? "At least 10 characters"
                    : "Enter your password"
                }
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>

            {isRegistration && (
              <>
                <label
                  className="form-label confirm-password-label"
                  htmlFor="confirm-password"
                >
                  Confirm password
                </label>
                <input
                  id="confirm-password"
                  className="text-input"
                  type="password"
                  autoComplete="new-password"
                  maxLength={72}
                  required
                  placeholder="Enter your password again"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </>
            )}

            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}

            <button
              className="button button-primary login-submit"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? isRegistration
                  ? "Creating account..."
                  : "Signing in..."
                : isRegistration
                  ? "Create account"
                  : "Sign in"}
              {!isSubmitting && <ArrowRight size={17} />}
            </button>
          </form>

          {!adminAccess && (
            <>
              <div className="login-separator">
                <span />A PLACE FOR EVERY READER
                <span />
              </div>

              <p className="login-bottom-note">
                {isRegistration
                  ? "Already have an account?"
                  : "New to the library?"}{" "}
                <Link
                  to={isRegistration ? "/login" : "/register"}
                  state={location.state}
                >
                  {isRegistration ? "Sign in" : "Create an account"}
                </Link>
              </p>
            </>
          )}
        </div>

        {!adminAccess && (
          <div className="login-panel-footer">
            <span>© BOOKSCIAL</span>
            <span>MADE FOR CURIOUS MINDS</span>
          </div>
        )}
      </section>
    </main>
  );
}
