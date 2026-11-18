import { useEffect, useId, useRef, useState } from "react";
import CodeSlots, { type CodeSlotsStatus } from "./reactbits/CodeSlots";
import "../verification-code.css";

export function VerificationCode({
  value,
  onChange,
  status,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  status: CodeSlotsStatus;
  disabled: boolean;
}) {
  const id = useId();
  const field = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(38);
  useEffect(() => {
    const element = field.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize(
        Math.max(
          28,
          Math.min(52, Math.floor((entry.contentRect.width - 40) / 6)),
        ),
      );
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="verification-code" ref={field} aria-busy={disabled}>
      <label htmlFor={id}>Verification code</label>
      <CodeSlots
        value={value}
        onChange={onChange}
        status={status}
        disabled={disabled && status !== "success"}
        inputId={id}
        ariaLabel="Verification code"
        ariaDescribedBy={`${id}-hint`}
        length={6}
        autoFocus
        accentColor="#e6b99a"
        inkColor="#f2d5bd"
        slotColor="#24201d"
        digitColor="#30231b"
        dangerColor="#df9c88"
        slotSize={size}
        gap={8}
        radius={14}
        bounce={0.08}
        settle={0.55}
        rise={5}
        cascade={32}
      />
      <p id={`${id}-hint`} className="verification-hint">
        {status === "success"
          ? "Code accepted."
          : "Type all six digits, or paste the whole code."}
      </p>
    </div>
  );
}
