import { useEffect, useState } from "react";
import { onlineRequest } from "../lib/account";
const money = (v: unknown) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 4,
  }).format(Number(v) || 0);
interface UsageRow {
  day?: string;
  model?: string;
  purpose?: string;
  calls?: number;
  costUsd?: number;
  cost_usd?: number;
  cost?: number;
  reservedUsd?: number;
}
interface Usage {
  totals: UsageRow | UsageRow[];
  daily: UsageRow[];
  models: UsageRow[];
  purposes: UsageRow[];
  projectedMonthlyUsd: number;
  limits: Record<string, number | string>;
}
export function CompanionUsage() {
  const [data, setData] = useState<Usage | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    void onlineRequest("/api/online/companion-usage")
      .then((next) => {
        if (live) setData(next);
      })
      .catch(() => {
        if (live)
          setError(
            "Companion usage is available only to the owner. Try again if you have access.",
          );
      });
    return () => {
      live = false;
    };
  }, []);
  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p role="status">Opening companion usage…</p>;
  const total = Array.isArray(data.totals) ? data.totals[0] : data.totals;
  const limitLabel: Record<string, string> = {
    nightsPerDay: "Nights per player per day",
    playerDayMicrousd: "Per player per day",
    nightMicrousd: "Per room per night",
    monthMicrousd: "Global monthly budget",
  };
  const table = (
    title: string,
    rows: UsageRow[],
    key: "day" | "model" | "purpose",
  ) => (
    <section className="companion-usage-section">
      <h3>{title}</h3>
      {!rows.length ? (
        <p>No model calls recorded.</p>
      ) : (
        <div
          className="companion-table-scroll"
          tabIndex={0}
          role="region"
          aria-label={title}
        >
          <table>
            <thead>
              <tr>
                <th scope="col">{key}</th>
                <th scope="col">Calls</th>
                <th scope="col">Estimated cost</th>
                <th scope="col">Pending reserve</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r[key]}-${i}`}>
                  <th scope="row">{r[key]}</th>
                  <td>{r.calls ?? 0}</td>
                  <td>{money(r.costUsd ?? r.cost_usd ?? r.cost)}</td>
                  <td>{money(r.reservedUsd)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
  return (
    <section className="companion-usage">
      <h2>Companion usage</h2>
      <p>
        Estimated provider spend. No player memories or conversation contents
        are shown here.
      </p>
      <dl className="companion-usage-totals">
        <div>
          <dt>Recorded spend</dt>
          <dd>{money(total?.costUsd ?? total?.cost_usd)}</dd>
        </div>
        <div>
          <dt>Projected month</dt>
          <dd>{money(data.projectedMonthlyUsd)}</dd>
        </div>
        <div>
          <dt>Pending reserve</dt>
          <dd>{money(total?.reservedUsd)}</dd>
        </div>
      </dl>
      <p>
        Pending reserves hold space for in-flight or uncertain calls until they
        settle.
      </p>
      {table("By day", data.daily ?? [], "day")}
      {table("By model", data.models ?? [], "model")}
      {table("By purpose", data.purposes ?? [], "purpose")}
      <section>
        <h3>Configured limits</h3>
        <dl className="companion-limit-list">
          {Object.entries(data.limits ?? {}).map(([key, value]) => (
            <div key={key}>
              <dt>
                {limitLabel[key] ??
                  key.replaceAll("_", " ").replace(/([a-z])([A-Z])/g, "$1 $2")}
              </dt>
              <dd>
                {key.endsWith("Microusd")
                  ? money(Number(value) / 1e6)
                  : String(value)}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </section>
  );
}
