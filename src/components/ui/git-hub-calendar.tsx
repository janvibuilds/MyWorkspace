"use client";

import { useLayoutEffect, useRef, useState } from "react";

export interface ContributionDay {
  date: string;
  count: number;
}

const LEVEL_CLASSES = [
  "bg-foreground/[0.08]",
  "bg-foreground/30",
  "bg-foreground/55",
  "bg-foreground/80",
  "bg-foreground",
];

const dateFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const monthFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  timeZone: "UTC",
});

const toUTC = (date: string) => new Date(`${date}T00:00:00Z`);

export function GitHubCalendar({
  data,
  className,
}: {
  data: ContributionDay[];
  className?: string;
}) {
  const [tip, setTip] = useState<{ x: number; y: number; label: string } | null>(
    null,
  );
  const [tipLeft, setTipLeft] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);

  const days = [...data].sort((a, b) => a.date.localeCompare(b.date));
  const max = Math.max(1, ...days.map((day) => day.count));
  const levelOf = (count: number) =>
    count === 0 ? 0 : Math.max(1, Math.ceil((count / max) * 4));
  // Contrast rule (proven by the verify script's >=3:1 checks in both
  // themes): level 1 reads light-on-dark, levels 2-4 flip to dark text.
  const textClassOf = (level: number) =>
    level === 0 ? "" : level === 1 ? "text-foreground" : "text-background";

  const startPad = days.length ? toUTC(days[0].date).getUTCDay() : 0;
  const cells: (ContributionDay | null)[] = [
    ...Array<null>(startPad).fill(null),
    ...days,
    ...Array<null>((7 - ((startPad + days.length) % 7)) % 7).fill(null),
  ];
  const weeks = Math.max(1, Math.ceil(cells.length / 7));

  const months: { col: number; label: string }[] = [];
  let previousMonth = -1;
  for (let week = 0; week < weeks; week++) {
    const firstReal = cells.slice(week * 7, week * 7 + 7).find(Boolean);
    if (!firstReal) continue;
    const month = toUTC(firstReal.date).getUTCMonth();
    if (month !== previousMonth) {
      months.push({
        col: week,
        label: monthFormatter.format(toUTC(firstReal.date)),
      });
      previousMonth = month;
    }
  }

  // Keep the tooltip inside the visible width (it sits outside the scroller,
  // so this is the window the user can actually see).
  useLayoutEffect(() => {
    if (!tip || !containerRef.current || !tipRef.current) return;
    const half = tipRef.current.offsetWidth / 2;
    setTipLeft(
      Math.min(Math.max(tip.x, half), containerRef.current.offsetWidth - half),
    );
  }, [tip]);

  const total = days.reduce((sum, day) => sum + day.count, 0);
  const range = days.length
    ? `${days[0].date} to ${days[days.length - 1].date}`
    : "no data";

  const showTip = (
    event: React.MouseEvent<HTMLSpanElement>,
    day: ContributionDay,
  ) => {
    const container = containerRef.current;
    if (!container) return;
    const cell = event.currentTarget.getBoundingClientRect();
    const box = container.getBoundingClientRect();
    setTip({
      x: cell.left - box.left + cell.width / 2,
      y: cell.top - box.top,
      label: `${day.count === 0 ? "No" : day.count} contribution${day.count === 1 ? "" : "s"} on ${dateFormatter.format(toUTC(day.date))}`,
    });
  };

  return (
    <div
      className={className}
      role="img"
      aria-label={`GitHub contributions from ${range}: ${total} contributions`}
    >
      <div ref={containerRef} className="relative flex gap-2">
        {tip && (
          <div
            ref={tipRef}
            role="tooltip"
            className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md border border-border bg-background px-2 py-1 text-[11px] leading-none text-foreground shadow-md"
            style={{
              left: tipLeft,
              top: tip.y,
              transform: "translate(-50%, calc(-100% - 6px))",
            }}
          >
            {tip.label}
          </div>
        )}
        <div className="min-w-0 flex-1 overflow-x-auto scrollbar-none" data-calendar-scroll>
          <div className="min-w-[560px]">
            <div className="relative mb-1 h-3">
              {months.map(({ col, label }) => (
                <span
                  key={`${label}-${col}`}
                  className="absolute top-0 text-[10px] leading-none text-muted-foreground"
                  style={{ left: `${(col / weeks) * 100}%` }}
                >
                  {label}
                </span>
              ))}
            </div>
            <div
              className="grid grid-flow-col grid-rows-7 gap-[2px]"
              style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}
              onMouseLeave={() => setTip(null)}
            >
              {cells.map((day, index) => {
                if (!day) {
                  return (
                    <span
                      key={`pad-${index}`}
                      aria-hidden
                      className="aspect-square w-full rounded-full"
                    />
                  );
                }
                const level = levelOf(day.count);
                return (
                  <span
                    key={day.date}
                    data-date={day.date}
                    data-count={day.count}
                    className={`flex aspect-square w-full items-center justify-center overflow-hidden rounded-full transition-colors duration-150 hover:ring-1 hover:ring-foreground/30 ${LEVEL_CLASSES[level]} ${textClassOf(level)}`}
                    onMouseEnter={(event) => showTip(event, day)}
                  >
                    {day.count > 0 && (
                      <span className="text-[7px] sm:text-[8px] leading-none tabular-nums">
                        {day.count}
                      </span>
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground">
        <span>Less</span>
        {LEVEL_CLASSES.map((cellClass) => (
          <span
            key={cellClass}
            className={`h-[11px] w-[11px] rounded-full ${cellClass}`}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
