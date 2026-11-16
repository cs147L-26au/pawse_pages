// src/hooks/useCountdown.ts
// Time left in the walk. NOTE: Andy owns the real timer logic —
// this is a simple stand-in so the footer works now. Swap for his when ready.

import { useEffect, useState } from "react";

export function useCountdown(plannedMinutes: number, startedAt: number) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15_000); // refresh every 15 s
    return () => clearInterval(id);
  }, []);

  const elapsedMin = (now - startedAt) / 60_000;
  return Math.max(0, Math.ceil(plannedMinutes - elapsedMin)); // minutes left
}
