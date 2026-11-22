import { useEffect, useState, type FormEvent } from "react";
import {
  accountClient,
  clearAccountToken,
  onlineRequest,
} from "../lib/account";
import { VerificationCode } from "./VerificationCode";
export function EmailEntry({
  onSignedIn,
  onPassword,
}: {
  onSignedIn: () => Promise<void>;
  onPassword: () => void;
}) {
  const [email, setEmail] = useState(""),
    [name, setName] = useState(""),
    [adult, setAdult] = useState(false),
    [findable, setFindable] = useState(false),
    [sent, setSent] = useState(false),
    [code, setCode] = useState(""),
    [error, setError] = useState(""),
    [pending, setPending] = useState(false);
  const [cooldown, setCooldown] = useState(0),
    [sentEmail, setSentEmail] = useState("");
  const [codeStatus, setCodeStatus] = useState<"idle" | "error" | "success">(
    "idle",
  );
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending || !accountClient) return;
    setPending(true);
    setError("");
    try {
      if (!sent) {
        if (cooldown && sentEmail === email.trim())
          throw new Error(
            `Wait ${cooldown} seconds before requesting another code.`,
          );
        const result = await accountClient.emailOtp.sendVerificationOtp({
          email: email.trim(),
          type: "sign-in",
        });
        if (result.error)
          throw new Error(result.error.message ?? "Could not send your code.");
        setSent(true);
        setCooldown(60);
        setSentEmail(email.trim());
        setCodeStatus("idle");
      } else {
        const result = await accountClient.signIn.emailOtp({
          email: email.trim(),
          otp: code,
        });
        if (result.error) {
          if (/OTP|VERIFICATION/i.test(result.error.code ?? ""))
            setCodeStatus("error");
          throw new Error(result.error.message ?? "That code did not work.");
        }
        setCodeStatus("success");
        clearAccountToken();
        const account = await onlineRequest("/api/online/account");
        if (!account.adultConfirmed)
          await onlineRequest("/api/online/account", {
            name: name.trim(),
            bio: "",
            avatar: 0,
            color: 0,
            adultConfirmed: adult,
            discoverable: findable,
            via: new URLSearchParams(location.search).has("invite")
              ? "invite"
              : "direct",
          });
        if (account.adultConfirmed && findable)
          await onlineRequest("/api/online/discovery", {
            action: "visibility",
            visible: true,
          });
        await onSignedIn();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setPending(false);
    }
  };
  return (
    <>
      <h1>{sent ? "Check your inbox." : "Your seat starts here."}</h1>
      <p>
        {sent
          ? `Enter the six-digit code sent to ${email}.`
          : "Join with an email code. No password to remember."}
      </p>
      <form className="account-form" onSubmit={submit}>
        {sent ? (
          <VerificationCode
            value={code}
            onChange={(value) => {
              setCode(value);
              if (codeStatus === "error") setCodeStatus("idle");
            }}
            status={codeStatus}
            disabled={pending}
          />
        ) : (
          <>
            <label>
              What should we call you?
              <input
                autoComplete="nickname"
                maxLength={20}
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
            <label className="account-check">
              <input
                type="checkbox"
                checked={findable}
                onChange={(e) => setFindable(e.target.checked)}
              />
              <span>
                Let other verified players find my profile and send a nudge.
                Optional; you can change this later.
              </span>
            </label>
          </>
        )}
        {error && (
          <p role="alert" className="online-error">
            {error}
          </p>
        )}
        <button
          className="online-primary"
          disabled={
            pending ||
            (!sent && !adult) ||
            (sent && code.length !== 6) ||
            (!sent && cooldown > 0 && sentEmail === email.trim())
          }
        >
          {pending
            ? "One moment…"
            : sent
              ? "Join the table"
              : "Send my sign-in code"}
        </button>
        {!sent && cooldown > 0 && sentEmail === email.trim() && (
          <p role="status">A new code is available in {cooldown} seconds.</p>
        )}
        {sent && (
          <button
            type="button"
            className="account-text-button"
            onClick={() => {
              setSent(false);
              setCode("");
            }}
          >
            Use another email or request a new code
          </button>
        )}
      </form>
      <button className="account-text-button" onClick={onPassword}>
        Use email and password instead
      </button>
    </>
  );
}
