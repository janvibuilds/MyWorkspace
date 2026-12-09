import Link from "next/link";
import { ArrowUpRight, Github } from "lucide-react";
import {
  GitHubCalendar,
  type ContributionDay,
} from "@/components/ui/git-hub-calendar";

const CONTRIBUTIONS_API =
  "https://github-contributions-api.jogruber.de/v4/janvibuilds?y=last";

// Display window: last Feb → today (user's choice — fewer columns, bigger
// numbered circles). Year for the total label derives from this constant.
const START_DATE = "2026-02-01";

interface ContributionsResponse {
  total: Record<string, number>;
  contributions: { date: string; count: number; level: number }[];
}

async function getContributions(): Promise<{
  days: ContributionDay[];
  total: number;
} | null> {
  try {
    const response = await fetch(CONTRIBUTIONS_API, {
      next: { revalidate: 3600 },
    });
    if (!response.ok) return null;
    const data: ContributionsResponse = await response.json();
    const days = data.contributions
      .filter(({ date }) => date >= START_DATE)
      .map(({ date, count }) => ({ date, count }));
    return { days, total: days.reduce((sum, day) => sum + day.count, 0) };
  } catch {
    return null;
  }
}

export default async function GitHubContributions() {
  const contributions = await getContributions();

  return (
    <section id="github">
      <div className="flex items-center py-2 px-4 border-b border-dashed border-border">
        <h2 className="text-2xl font-semibold flex items-center">github.</h2>
      </div>

      {contributions ? (
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-muted-foreground">
              {contributions.total.toLocaleString("en")} contributions in{" "}
              {START_DATE.slice(0, 4)}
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
          <GitHubCalendar data={contributions.days} />
        </div>
      ) : (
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
      )}
    </section>
  );
}
