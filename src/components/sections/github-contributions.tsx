"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Github } from "lucide-react";

// =============================================
// TYPES
// =============================================
interface ContributionDay {
  date: string;
  count: number;
  level: number;
}

interface ContributionData {
  total: { [year: string]: number };
  contributions: ContributionDay[];
}

interface GitHubEvent {
  id: string;
  type: string;
  actor: { login: string };
  repo: { name: string };
  payload: {
    action?: string;
    commit?: { message: string };
    commits?: { message: string }[];
    pull_request?: { title: string };
    issue?: { title: string };
    ref?: string;
    ref_type?: string;
  };
  created_at: string;
}

// =============================================
// HELPER FUNCTIONS
// =============================================
function getIntensityLevel(count: number, max: number): number {
  if (count === 0) return 0;
  const ratio = count / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

function getIntensityColor(level: number): string {
  const colors = [
    "hsl(0, 0%, 13%)",
    "hsl(142, 76%, 20%)",
    "hsl(142, 76%, 30%)",
    "hsl(142, 76%, 40%)",
    "hsl(142, 76%, 50%)",
  ];
  return colors[level];
}

function formatEventTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "1d ago";
  return `${diffDays}d ago`;
}

function formatEventType(event: GitHubEvent): { action: string; detail: string } {
  const type = event.type;
  const payload = event.payload;
  const repoName = event.repo.name.split("/")[1];

  switch (type) {
    case "PushEvent":
      return {
        action: "Pushed commits to",
        detail: repoName,
        commit: payload.commits?.[0]?.message || payload.commit?.message,
      } as { action: string; detail: string; commit?: string };
    case "PullRequestEvent":
      return {
        action: `${payload.action === "opened" ? "Opened" : "Updated"} PR in`,
        detail: repoName,
      };
    case "IssuesEvent":
      return {
        action: `${payload.action === "opened" ? "Opened" : "Updated"} issue in`,
        detail: repoName,
      };
    case "CreateEvent":
      return {
        action: `Created ${payload.ref_type}`,
        detail: payload.ref || repoName,
      };
    case "ReleaseEvent":
      return {
        action: "Released in",
        detail: repoName,
      };
    case "ForkEvent":
      return {
        action: "Forked",
        detail: repoName,
      };
    default:
      return {
        action: "Activity in",
        detail: repoName,
      };
  }
}

// =============================================
// MAIN COMPONENT
// =============================================
export default function GitHubContributions() {
  const [contributions, setContributions] = useState<ContributionData | null>(null);
  const [events, setEvents] = useState<GitHubEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tooltip, setTooltip] = useState<{
    visible: boolean;
    x: number;
    y: number;
    date: string;
    count: number;
  }>({ visible: false, x: 0, y: 0, date: "", count: 0 });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [contribRes, eventsRes] = await Promise.all([
          fetch("https://github-contributions-api.jogruber.de/v4/janvibuilds?y=last"),
          fetch("https://api.github.com/users/janvibuilds/events/public?per_page=15"),
        ]);

        if (contribRes.ok) {
          const contribData = await contribRes.json();
          setContributions(contribData);
        }

        if (eventsRes.ok) {
          const eventsData = await eventsRes.json();
          setEvents(eventsData.slice(0, 5));
        }
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter meaningful events
  const meaningfulEvents = events.filter((e) =>
    ["PushEvent", "PullRequestEvent", "IssuesEvent", "CreateEvent", "ReleaseEvent", "ForkEvent"].includes(e.type)
  ).slice(0, 4);

  // Get all contributions for the full year grid
  const recentContribs = contributions?.contributions || [];
  const maxCount = Math.max(...recentContribs.map((d) => d.count), 1);

  // Group by week (7 days each)
  const weeks: ContributionDay[][] = [];
  for (let i = 0; i < recentContribs.length; i += 7) {
    weeks.push(recentContribs.slice(i, i + 7));
  }

  return (
    <section id="github">
      <div className="flex items-center py-2 px-4 border-b border-dashed border-border">
        <h2 className="text-2xl font-semibold flex items-center">
          github.
        </h2>
      </div>

      {loading ? (
        <div className="p-4">
          <div className="animate-pulse space-y-3">
            <div className="h-24 bg-muted/30 rounded" />
            <div className="h-16 bg-muted/30 rounded" />
          </div>
        </div>
      ) : error ? (
        <div className="p-4 text-center">
          <p className="text-sm text-muted-foreground mb-2">
            GitHub activity unavailable
          </p>
          <Link
            href="https://github.com/janvibuilds"
            target="_blank"
            rel="noopener noreferrer"
            className="btn px-3 py-2 text-sm inline-flex items-center gap-2"
          >
            <Github className="w-4 h-4" />
            View GitHub
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-dashed divide-border">
          {/* Contribution Graph */}
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm text-muted-foreground">
                {contributions?.total?.lastYear || 0} contributions in the last year
              </p>
              <Link
                href="https://github.com/janvibuilds"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-muted-foreground hover:text-link transition-colors inline-flex items-center gap-1"
              >
                View GitHub
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>

            {/* Contribution Grid */}
            <div
              className="overflow-x-auto scrollbar-none"
              onMouseLeave={() => setTooltip((t) => ({ ...t, visible: false }))}
            >
              <div className="inline-flex gap-[3px]">
                {weeks.map((week, wi) => (
                  <div key={wi} className="flex flex-col gap-[3px]">
                    {week.map((day) => {
                      const level = getIntensityLevel(day.count, maxCount);
                      return (
                        <div
                          key={day.date}
                          className="w-[11px] h-[11px] rounded-[2px] cursor-pointer transition-colors duration-150 hover:ring-1 hover:ring-muted-foreground/30"
                          style={{ backgroundColor: getIntensityColor(level) }}
                          onMouseEnter={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setTooltip({
                              visible: true,
                              x: rect.left + rect.width / 2,
                              y: rect.top - 8,
                              date: new Date(day.date).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              }),
                              count: day.count,
                            });
                          }}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Tooltip */}
              {tooltip.visible && (
                <div
                  className="fixed z-50 px-2 py-1 text-xs bg-foreground text-background rounded shadow-lg pointer-events-none whitespace-nowrap"
                  style={{
                    left: tooltip.x,
                    top: tooltip.y,
                    transform: "translate(-50%, -100%)",
                  }}
                >
                  {tooltip.count} contribution{tooltip.count !== 1 ? "s" : ""} on {tooltip.date}
                </div>
              )}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-1.5 mt-2 text-[10px] text-muted-foreground">
              <span>Less</span>
              {[0, 1, 2, 3, 4].map((level) => (
                <div
                  key={level}
                  className="w-[11px] h-[11px] rounded-[2px]"
                  style={{ backgroundColor: getIntensityColor(level) }}
                />
              ))}
              <span>More</span>
            </div>
          </div>

          {/* Activity Feed */}
          {meaningfulEvents.length > 0 && (
            <div className="p-4">
              <h3 className="text-sm font-medium text-foreground mb-3">activity</h3>
              <div className="space-y-3">
                {meaningfulEvents.map((event) => {
                  const { action, detail, commit } = formatEventType(event) as {
                    action: string;
                    detail: string;
                    commit?: string;
                  };
                  return (
                    <div key={event.id} className="flex gap-3 text-sm">
                      <div className="flex-shrink-0 mt-1.5">
                        <div className="w-1.5 h-1.5 rounded-full bg-[hsl(142,76%,46%)]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-muted-foreground leading-relaxed">
                          <span className="text-foreground font-medium">{action}</span>{" "}
                          <Link
                            href={`https://github.com/${event.repo.name}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="link font-medium"
                          >
                            {detail}
                          </Link>
                        </p>
                        {commit && (
                          <p className="text-xs text-muted-foreground/70 truncate mt-0.5">
                            {commit}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground/50 mt-0.5">
                          {formatEventTime(event.created_at)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
