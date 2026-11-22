import { useEffect, useState } from "react";
import drop from "../data/fresh-drop.json";
export function FreshDropNotice() {
  const [fresh, setFresh] = useState(
    () => Date.now() < Date.parse(drop.releasedAt) + 30 * 86400000,
  );
  useEffect(() => {
    const t = setInterval(
      () => setFresh(Date.now() < Date.parse(drop.releasedAt) + 30 * 86400000),
      60000,
    );
    return () => clearInterval(t);
  }, []);
  return fresh ? (
    <p className="fresh-drop-notice">
      <span>New · {drop.title}</span> {drop.description} Find them in How Well
      Do You Know Me?, We Belong Together, and the mix.
    </p>
  ) : null;
}
