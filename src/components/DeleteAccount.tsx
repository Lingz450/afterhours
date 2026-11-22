import { useState } from "react";
import {
  accountClient,
  onlineRequest,
  clearAccountToken,
} from "../lib/account";
export function DeleteAccount() {
  const [open, setOpen] = useState(false),
    [confirm, setConfirm] = useState(""),
    [password, setPassword] = useState(""),
    [pending, setPending] = useState(false),
    [error, setError] = useState("");
  if (!open)
    return (
      <button
        className="account-text-button delete-account"
        onClick={() => setOpen(true)}
      >
        Delete my account…
      </button>
    );
  return (
    <form
      className="account-form delete-account"
      onSubmit={(e) => {
        e.preventDefault();
        if (!accountClient || pending) return;
        setPending(true);
        setError("");
        void (async () => {
          const intent = await onlineRequest("/api/online/delete-intent", {
            confirm,
          });
          const result = await accountClient.deleteUser(
            password ? { password } : {},
          );
          if (result.error)
            throw new Error(
              result.error.message ??
                "Sign in with a fresh email code or password, then try again.",
            );
          const response = await fetch("/api/account/deletion-complete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: intent.token }),
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.error);
          clearAccountToken();
          for (const key of Object.keys(localStorage))
            if (key.startsWith("afterhours:")) localStorage.removeItem(key);
          location.assign("/");
        })()
          .catch((e) => setError(e.message))
          .finally(() => setPending(false));
      }}
    >
      <h3>Delete your account permanently</h3>
      <p>
        This removes your sign-in, profile, connections, saved history, and your
        shared temporary rooms. Other people’s independent history remains.
        Safety evidence already submitted may remain for its review period
        without your profile link.
      </p>
      <label>
        Type DELETE MY ACCOUNT
        <input
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="off"
          required
        />
      </label>
      <label>
        Your password, if you use one
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
      </label>
      <p>
        For email-code accounts, sign in again first if your session is no
        longer fresh. The account provider requires confirmation before data
        cleanup.
      </p>
      {error && <p role="alert">{error}</p>}
      <button
        className="online-primary"
        disabled={pending || confirm !== "DELETE MY ACCOUNT"}
      >
        {pending ? "Removing account…" : "Permanently delete my account"}
      </button>
      <button
        type="button"
        className="account-text-button"
        disabled={pending}
        onClick={() => setOpen(false)}
      >
        Keep my account
      </button>
    </form>
  );
}
