"use client";

import { useEffect, useState } from "react";

const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "America/Guayaquil",
  hourCycle: "h23",
  hour: "2-digit",
  minute: "2-digit",
});

function minutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function OpenStatus({ hours }: { hours: string }) {
  const range = hours.match(/\b([01]?\d:[0-5]\d|2[0-3]:[0-5]\d)\s*(?:[-–—]|a)\s*([01]?\d:[0-5]\d|2[0-3]:[0-5]\d)\b/i);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const update = () => setNow(minutes(clock.format(new Date())));
    const first = setTimeout(update, 0);
    const timer = setInterval(update, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  if (!range) return null;
  const [, start, end] = range;
  const from = minutes(start);
  const to = minutes(end);
  const open = now !== null && (from > to ? now >= from || now < to : now >= from && now < to);

  return (
    <div role="status" className="mt-3 min-h-7">
      {now !== null && (
        <span className="inline-flex items-center gap-2 rounded-full bg-black/25 px-3 py-1 text-sm font-semibold text-white">
          <span aria-hidden="true">{open ? "🟢" : "🔴"}</span>
          {open ? `Abierto ahora · cierra a las ${end}` : `Cerrado · abrimos a las ${start}`}
        </span>
      )}
    </div>
  );
}
