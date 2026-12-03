import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const BADGES = [
  {
    name: "Supercontributor",
    description: "Outstanding open source contributions",
    icon: "🏆",
    color: "from-yellow-500/20 to-amber-500/20",
    border: "border-yellow-500/30",
  },
  {
    name: "Contributor Level 4",
    description: "High activity contributor",
    icon: "🚀",
    color: "from-purple-500/20 to-violet-500/20",
    border: "border-purple-500/30",
  },
  {
    name: "Contributor Level 3",
    description: "Active contributor",
    icon: "⭐",
    color: "from-purple-500/15 to-violet-500/15",
    border: "border-purple-400/25",
  },
  {
    name: "Contributor Level 2",
    description: "Regular contributor",
    icon: "✨",
    color: "from-purple-500/10 to-violet-500/10",
    border: "border-purple-400/20",
  },
  {
    name: "Contributor Level 1",
    description: "Rising contributor",
    icon: "🌟",
    color: "from-purple-500/8 to-violet-500/8",
    border: "border-purple-400/15",
  },
  {
    name: "Contributor Level 0",
    description: "First contributions",
    icon: "🌱",
    color: "from-purple-500/5 to-violet-500/5",
    border: "border-purple-400/10",
  },
  {
    name: "Plant a Tree",
    description: "2025 — Environmental impact",
    icon: "🌳",
    color: "from-emerald-500/20 to-green-500/20",
    border: "border-emerald-500/30",
  },
  {
    name: "Baby Bird",
    description: "Early adopter badge",
    icon: "🐣",
    color: "from-cyan-500/20 to-teal-500/20",
    border: "border-cyan-500/30",
  },
];

export default function HolopinBoard() {
  return (
    <section id="badges">
      <div className="flex items-center py-2 px-4 border-b border-dashed border-border">
        <h2 className="text-2xl font-semibold flex items-center">
          badges.
        </h2>
      </div>

      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-muted-foreground">
            Achievements & certifications
          </p>
          <Link
            href="https://holopin.io/@janvi100104"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted-foreground hover:text-link transition-colors inline-flex items-center gap-1"
          >
            View on Holopin
            <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Badge Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {BADGES.map((badge) => (
            <Link
              key={badge.name}
              href="https://holopin.io/@janvi100104"
              target="_blank"
              rel="noopener noreferrer"
              className={`group p-3 rounded-lg border ${badge.border} bg-gradient-to-br ${badge.color} transition-all hover:scale-[1.02] hover:shadow-md`}
            >
              <div className="text-2xl mb-1.5">{badge.icon}</div>
              <p className="text-xs font-medium text-foreground leading-tight">
                {badge.name}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">
                {badge.description}
              </p>
            </Link>
          ))}
        </div>

        {/* Holopin Board Link */}
        <div className="flex justify-center mt-4">
          <Link
            href="https://holopin.io/@janvi100104"
            target="_blank"
            rel="noopener noreferrer"
            className="btn px-4 py-2 text-sm inline-flex items-center gap-2"
          >
            Collect badges on Holopin
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
