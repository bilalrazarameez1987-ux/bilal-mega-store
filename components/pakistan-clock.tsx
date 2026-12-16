"use client";

import { useEffect, useState } from "react";

const TIME_ZONE = "Asia/Karachi";

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

type ClockParts = {
  time: string;
  date: string;
};

function getPakistanClockParts(now: Date): ClockParts {
  return {
    time: timeFormatter.format(now),
    date: dateFormatter.format(now),
  };
}

export function PakistanClock({ className = "" }: { className?: string }) {
  const [parts, setParts] = useState<ClockParts | null>(null);

  useEffect(() => {
    const update = () => setParts(getPakistanClockParts(new Date()));
    update();

    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div
      className={`pakistan-clock${className ? ` ${className}` : ""}`}
      aria-live="off"
      aria-label="Current Pakistan time"
    >
      <span className="pakistan-clock-label">Pakistan Time</span>
      <span className="pakistan-clock-time" suppressHydrationWarning>
        {parts?.time ?? "--:--:-- --"}
      </span>
      <span className="pakistan-clock-date" suppressHydrationWarning>
        {parts?.date ?? "Loading date..."}
      </span>
    </div>
  );
}
