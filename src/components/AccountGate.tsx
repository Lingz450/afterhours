import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import {
  accountClient,
  clearAccountToken,
  onlineRequest,
} from "../lib/account";
import type { PlayerProfile } from "../lib/profile";
import { Logo } from "./Lobby";
import { ThemeToggle } from "./ThemeToggle";
import { PrintedCard } from "./LandingCards";
import { VerificationCode } from "./VerificationCode";
import { TableLoading } from "./TableLoading";
import { InviteWelcome } from "./InviteWelcome";
import { EmailEntry } from "./EmailEntry";
import {
  forgetAccountProfile,
  rememberAccountProfile,
} from "../lib/landing-account";
import type { CodeSlotsStatus } from "./reactbits/CodeSlots";

export interface OnlineProfile extends PlayerProfile {
  id: string;
}
interface AccountUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
}
export interface OnlineAccount {
  user: AccountUser;
  profile: OnlineProfile;
  saveProfile: (profile: PlayerProfile) => Promise<void>;
  signOut: () => Promise<void>;
}

export function AccountGate({
  onHome,
  children,
}: {
  onHome: () => void;
  children: (account: OnlineAccount) => ReactNode;
}) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [profile, setProfile] = useState<OnlineProfile | null>(null);
  const [error, setError] = useState("");
  const [restricted, setRestricted] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [name, setName] = useState("");
  const [adult, setAdult] = useState(false);
  const [findable, setFindable] = useState(false);
  const [passwordless, setPasswordless] = useState(() =>
    new URLSearchParams(location.search).has("invite"),
  );
  const [saving, setSaving] = useState(false);
  const refresh = async () => {
    setError("");
    setRestricted(false);
    setCanReview(false);
    setLoading(true);
    setProfile(null);
    try {
      if (!accountClient)
        throw new Error("Online sign-in is not configured yet.");
      const result = await accountClient.getSession();
      if (result.error)
        throw new Error(result.error.message ?? "Sign-in is taking a moment.");
      const next = result.data?.user ?? null;
      setUser(next);
      if (!next) forgetAccountProfile();
      setName(next?.name?.slice(0, 20) ?? "");
      if (next?.emailVerified) {
        const data = await onlineRequest("/api/online/account");
        setProfile(data.adultConfirmed ? data.profile : null);
        if (data.adultConfirmed) rememberAccountProfile(data.profile);
      } else setProfile(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reach sign-in.");
      if ((e as { status?: number })?.status === 403) {
        setRestricted(true);
        try {
          const access = await onlineRequest("/api/online/review-access");
          setCanReview(access.allowed === true);
        } catch {
          /* Review access remains denied. */
        }
      }
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Bootstrap the external managed-auth session.
    void refresh();
  }, []);
  const saveProfile = async (next: PlayerProfile) => {
    const data = await onlineRequest("/api/online/account", {
      ...next,
      adultConfirmed: adult || Boolean(profile),
      ...(!profile
        ? {
            discoverable: findable,
            via: new URLSearchParams(location.search).has("invite")
              ? "invite"
              : "direct",
          }
        : {}),
    });
    setProfile(data.profile);
    rememberAccountProfile(data.profile);
  };
  const signOut = async () => {
    if (!accountClient) return;
    const result = await accountClient.signOut();
    if (result.error) throw new Error(result.error.message);
    clearAccountToken();
    forgetAccountProfile();
    setUser(null);
    setProfile(null);
    setRestricted(false);
  };
  const onboard = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      await saveProfile({ name: name.trim(), bio: "", avatar: 0, color: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };
  if (user?.emailVerified && profile)
    return children({ user, profile, saveProfile, signOut });
  // While the sign-in is checked, show the plain loading page. The sign-in
  // page itself would flash up for someone who is already signed in.
  if (loading) return <TableLoading onHome={onHome} />;
  return (
    <div className="online-shell account-screen">
      <header className="online-header">
        <Logo onClick={onHome} />
        <div className="online-header-actions">
          <ThemeToggle />
          <button className="online-back" onClick={onHome}>
            <ArrowLeft size={16} />
            Back to the games
          </button>
        </div>
      </header>
      <main className="auth-layout" id="main">
        <section
          className="auth-story"
          aria-label="Play together from anywhere"
        >
          <h2>
            Miles apart.
            <br />
            <em>Still at the table.</em>
          </h2>
          <p>
            Pick a card. Hear their story.
            <br />
            Stay up a little longer.
          </p>
          <div className="auth-card-art" aria-hidden="true">
            <div className="auth-deck-stack">
              <div className="auth-deck auth-deck-back">
                <PrintedCard game="never" />
              </div>
              <div className="auth-deck auth-deck-side">
                <PrintedCard game="rather" />
              </div>
              <div className="auth-deck auth-deck-front">
                <PrintedCard game="truth" />
              </div>
            </div>
          </div>
          <div className="auth-story-bottom">
            <span>
              <ShieldCheck size={16} /> Verified accounts
            </span>
            <span>
              <LockKeyhole size={15} /> Private rooms
            </span>
          </div>
        </section>
        <section className="account-panel" aria-label="Your account">
          <InviteWelcome />
          {new URLSearchParams(location.search).get("intent") ===
            "companion" && (
            <aside className="invite-welcome">
              <h2>Play with an AI companion.</h2>
              <p>
                Sign in and confirm you’re 18+ to choose a fictional AI
                character. Memory is optional and yours to control.
              </p>
            </aside>
          )}
          {restricted ? (
            <>
              <h1>Your table is paused.</h1>
              <p role="alert">{error}</p>
              <p>
                <a href="/?page=contact">Contact Afterhours</a> if you need help
                with your account.
              </p>
              {canReview && (
                <a className="online-primary" href="/?page=review">
                  Open safety review
                </a>
              )}
              <button
                className="account-text-button"
                onClick={() => void signOut().catch((e) => setError(e.message))}
              >
                Sign out
              </button>
            </>
          ) : user?.emailVerified ? (
            <>
              <h1>Make yourself at home.</h1>
              <p>
                Your email is verified. Choose the name your friends will see.
              </p>
              <form onSubmit={onboard} className="account-form">
                <label>
                  Your name
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={20}
                    autoComplete="nickname"
                    required
                  />
                </label>
                <label className="account-check">
                  <input
                    type="checkbox"
                    checked={adult}
                    onChange={(e) => setAdult(e.target.checked)}
                    required
                  />
                  <span>I’m 18 or older and happy to play.</span>
                </label>
                {error && (
                  <p className="online-error" role="alert">
                    {error}
                  </p>
                )}
                <label className="account-check">
                  <input
                    type="checkbox"
                    checked={findable}
                    onChange={(e) => setFindable(e.target.checked)}
                  />
                  <span>
                    Let other verified players find me and send a nudge.
                    Optional; change it later in Your people.
                  </span>
                </label>
                <button className="online-primary" disabled={saving || !adult}>
                  {saving ? "Saving…" : "Come on in"}
                  <ArrowRight size={17} />
                </button>
              </form>
            </>
          ) : passwordless ? (
            <EmailEntry
              onSignedIn={refresh}
              onPassword={() => setPasswordless(false)}
            />
          ) : (
            <>
              <SignInPanel onSignedIn={refresh} initialError={error} />
              <button
                className="account-text-button"
                onClick={() => setPasswordless(true)}
              >
                Sign in with an email code
              </button>
            </>
          )}
        </section>
      </main>
    </div>
  );
}

function SignInPanel({
  onSignedIn,
  initialError,
}: {
  onSignedIn: () => Promise<void>;
  initialError: string;
}) {
  const [step, setStep] = useState<
    "signin" | "signup" | "verify" | "forgot" | "reset"
  >("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [codeStatus, setCodeStatus] = useState<CodeSlotsStatus>("idle");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    if (!cooldown) return;
    const t = setTimeout(() => setCooldown((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);
  const change = (next: typeof step) => {
    setStep(next);
    setPasswordVisible(false);
    setError("");
    setMessage("");
    setCode("");
    setCodeStatus("idle");
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if ((step === "verify" || step === "reset") && !/^\d{6}$/.test(code)) {
      setError("Enter all six digits from your email.");
      return;
    }
    setPending(true);
    setError("");
    setMessage("");
    try {
      if (!accountClient)
        throw new Error("Online sign-in is not configured yet.");
      if (step === "signup") {
        const result = await accountClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim(),
        });
        if (result.error)
          throw new Error(
            result.error.message ?? "Could not create your account.",
          );
        setStep("verify");
        setCooldown(60);
        setMessage("");
      } else if (step === "signin") {
        const result = await accountClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (result.error) {
          if (result.error.code === "EMAIL_NOT_VERIFIED") {
            setStep("verify");
            setCooldown(60);
            setMessage("Verify your email to finish signing in.");
            return;
          }
          throw new Error(
            result.error.message ?? "Check your email and password.",
          );
        }
        clearAccountToken();
        await onSignedIn();
      } else if (step === "verify") {
        const result = await accountClient.emailOtp.verifyEmail({
          email: email.trim(),
          otp: code.trim(),
        });
        if (result.error) {
          if (/OTP|VERIFICATION/i.test(result.error.code ?? ""))
            setCodeStatus("error");
          throw new Error(result.error.message ?? "That code did not work.");
        }
        setCodeStatus("success");
        await new Promise((resolve) => setTimeout(resolve, 650));
        clearAccountToken();
        const session = await accountClient.getSession();
        if (session.data?.user?.emailVerified) await onSignedIn();
        else {
          setStep("signin");
          setMessage("Email verified. Sign in to join your friends.");
          setCode("");
        }
      } else if (step === "forgot") {
        const result = await accountClient.forgetPassword.emailOtp({
          email: email.trim(),
        });
        if (result.error)
          throw new Error(
            result.error.message ?? "Could not request a reset code.",
          );
        setStep("reset");
        setCooldown(60);
        setMessage("If that email has an account, a reset code is on its way.");
      } else {
        const result = await accountClient.emailOtp.resetPassword({
          email: email.trim(),
          otp: code.trim(),
          password,
        });
        if (result.error) {
          if (/OTP|VERIFICATION/i.test(result.error.code ?? ""))
            setCodeStatus("error");
          throw new Error(
            result.error.message ?? "Could not reset your password.",
          );
        }
        setCodeStatus("success");
        await new Promise((resolve) => setTimeout(resolve, 650));
        clearAccountToken();
        setStep("signin");
        setPassword("");
        setCode("");
        setMessage("Password changed. Sign in with your new password.");
      }
    } catch (e) {
      const code = (e as { code?: string })?.code;
      const message =
        e instanceof Error
          ? e.message
          : "Sign-in is taking a moment. Try again.";
      // The auth adapter can throw provider errors instead of returning them.
      // Drain rejected codes in either path, but preserve input on network errors.
      if (
        (step === "verify" || step === "reset") &&
        (/OTP|VERIFICATION/i.test(code ?? "") ||
          /code.*(?:invalid|incorrect|expired|did not work)|(?:invalid|incorrect|expired).*code/i.test(
            message,
          ))
      )
        setCodeStatus("error");
      if (
        step === "signin" &&
        (code === "EMAIL_NOT_VERIFIED" ||
          /email.*not verified|verify.*email/i.test(message))
      ) {
        setStep("verify");
        setCooldown(60);
        setMessage("Verify your email to finish signing in.");
      } else setError(message);
    } finally {
      setPending(false);
    }
  };
  const resend = async () => {
    if (pending || cooldown || !accountClient) return;
    setPending(true);
    setError("");
    try {
      const result =
        step === "reset"
          ? await accountClient.forgetPassword.emailOtp({ email: email.trim() })
          : await accountClient.emailOtp.sendVerificationOtp({
              email: email.trim(),
              type: "email-verification",
            });
      if (result.error)
        throw new Error(result.error.message ?? "Could not send a new code.");
      setCooldown(60);
      setMessage("A new code is on its way. Check your spam folder too.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send a new code.");
    } finally {
      setPending(false);
    }
  };
  const titles = {
    signin: "Welcome back.",
    signup: "Join the table.",
    verify: "Check your inbox.",
    forgot: "Let’s get you back in.",
    reset: "A fresh password.",
  };
  return (
    <>
      {["signin", "signup"].includes(step) && (
        <div
          className="account-mode-switch"
          role="group"
          aria-label="Account access"
        >
          <button
            type="button"
            aria-label="Switch to sign in"
            disabled={pending}
            aria-pressed={step === "signin"}
            onClick={() => change("signin")}
          >
            Sign in
          </button>
          <button
            type="button"
            aria-label="Switch to create account"
            disabled={pending}
            aria-pressed={step === "signup"}
            onClick={() => change("signup")}
          >
            Create account
          </button>
        </div>
      )}
      <h1>{titles[step]}</h1>
      <p>
        {step === "verify" || step === "reset"
          ? `Enter the code sent to ${email}.`
          : step === "forgot"
            ? "Enter your email. We’ll send you a reset code."
            : step === "signup"
              ? "A name, an email, and a place at your friends’ table."
              : "Your next good night is one sign-in away."}
      </p>
      <form className="account-form" onSubmit={submit}>
        {step === "signup" && (
          <label>
            Your name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={20}
              autoComplete="nickname"
              required
            />
          </label>
        )}
        {!["verify", "reset"].includes(step) && (
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              maxLength={254}
              required
            />
          </label>
        )}
        {["verify", "reset"].includes(step) && (
          <VerificationCode
            value={code}
            status={codeStatus}
            disabled={pending}
            onChange={(next) => {
              setCode(next);
              if (next.length) {
                setCodeStatus("idle");
                setError("");
              }
            }}
          />
        )}
        {["signin", "signup", "reset"].includes(step) && (
          <div className="account-password-field">
            <label htmlFor="account-password-input">
              {step === "reset" ? "New password" : "Password"}
            </label>
            <span className="account-password">
              <input
                id="account-password-input"
                type={passwordVisible ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={step === "signin" ? 1 : 12}
                maxLength={128}
                autoComplete={
                  step === "signin" ? "current-password" : "new-password"
                }
                required
              />
              <button
                type="button"
                className="account-password-toggle"
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                aria-pressed={passwordVisible}
                onClick={() => setPasswordVisible((value) => !value)}
              >
                {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
            {step !== "signin" && <small>At least 12 characters.</small>}
          </div>
        )}
        {(error || initialError) && (
          <p className="online-error" role="alert">
            {error || initialError}
          </p>
        )}
        {message && (
          <p className="account-message" role="status">
            {message}
          </p>
        )}
        <button
          className="online-primary"
          disabled={
            pending ||
            ((step === "verify" || step === "reset") && code.length !== 6)
          }
        >
          {pending ? (
            <>
              <LoaderCircle className="spin" size={17} />
              One moment…
            </>
          ) : step === "signup" ? (
            "Create account"
          ) : step === "verify" ? (
            "Verify email"
          ) : step === "forgot" ? (
            "Send reset code"
          ) : step === "reset" ? (
            "Save new password"
          ) : (
            "Sign in"
          )}
          <ArrowRight size={17} />
        </button>
        {step === "signin" && (
          <button
            type="button"
            className="account-text-button"
            disabled={pending}
            onClick={() => change("forgot")}
          >
            Forgot your password?
          </button>
        )}
        {["verify", "reset"].includes(step) && (
          <button
            type="button"
            className="account-text-button"
            onClick={resend}
            disabled={pending || cooldown > 0}
          >
            {cooldown
              ? `Send another code in ${cooldown}s`
              : "Send another code"}
          </button>
        )}
      </form>
      <div className="account-switch">
        {step === "signin" ? (
          <>
            New here?{" "}
            <button disabled={pending} onClick={() => change("signup")}>
              Create an account
            </button>
          </>
        ) : (
          <button disabled={pending} onClick={() => change("signin")}>
            Back to sign in
          </button>
        )}
      </div>
      <p className="account-note">
        <LockKeyhole size={13} /> Your email stays private. Your friends see
        your name.
      </p>
    </>
  );
}
