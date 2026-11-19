import { ArrowLeft } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { Logo } from "./Lobby";
import "../table-loading.css";

export function TableLoader({
  title = "Opening your table…",
  description = "Getting your games ready.",
  compact = false,
}: {
  title?: string;
  description?: string;
  compact?: boolean;
}) {
  const Heading = compact ? "h2" : "h1";
  return (
    <section
      className={`table-loader${compact ? " table-loader--compact" : ""}`}
      role="status"
      aria-live="polite"
    >
      <div className="table-loader__cards" aria-hidden="true">
        <span className="table-loader__card table-loader__card--left" />
        <span className="table-loader__card table-loader__card--right" />
        <span className="table-loader__card table-loader__card--front">
          <BrandMark />
        </span>
      </div>
      <div className="table-loader__copy">
        <Heading>{title}</Heading>
        <p>{description}</p>
      </div>
    </section>
  );
}

export function TableLoading({ onHome }: { onHome: () => void }) {
  return (
    <main className="table-loading-page" aria-busy="true">
      <header className="table-loading-header">
        <Logo onClick={onHome} />
        <button className="table-loading-back" onClick={onHome}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back to the games
        </button>
      </header>
      <TableLoader />
    </main>
  );
}
