import { TECH_STACK, type TechItem } from "@/app/constants/data";

const Badge = ({ item }: { item: TechItem }) => (
  <li className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 py-1 pl-2 pr-3 text-xs font-medium text-foreground transition-colors duration-200 hover:border-border-hover hover:bg-hover-bg">
    {typeof item.icon === "string" ? (
      <img
        src={item.icon}
        alt=""
        aria-hidden="true"
        width={16}
        height={16}
        className="h-4 w-4 shrink-0"
        decoding="async"
      />
    ) : (
      <item.icon aria-hidden="true" className="h-4 w-4 shrink-0" />
    )}
    {item.name}
  </li>
);

const Skills = () => (
  <section id="skills">
    <div className="border-b border-dashed border-border px-4 py-4">
      <div className="flex items-center gap-3">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          TECHNICAL STACK
        </p>
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
      </div>
      <h2 className="mt-2 text-4xl font-semibold">Technical stack.</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Tools and technologies I work with.
      </p>
    </div>
    <ul className="divide-y divide-border border-b border-border">
      {TECH_STACK.map((row) => (
        <li
          key={row.index}
          className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-start sm:gap-4"
        >
          <div className="flex items-center gap-3 sm:w-36 sm:shrink-0">
            <span className="w-8 text-xs tabular-nums text-muted-foreground">
              {row.index}
            </span>
            <span className="text-sm font-medium">{row.category}</span>
          </div>
          <ul className="flex flex-wrap gap-2 sm:flex-1 sm:border-l sm:border-dashed sm:border-border sm:pl-4">
            {row.items.map((item) => (
              <Badge key={item.name} item={item} />
            ))}
          </ul>
        </li>
      ))}
    </ul>
  </section>
);

export default Skills;
