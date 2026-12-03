import { CURRENTLY } from "@/app/constants/data";

// =============================================
// MAIN COMPONENT
// =============================================
export default function Currently() {
  return (
    <section id="currently">
      <div className="flex items-center py-2 px-4 border-b border-dashed border-border">
        <h2 className="text-2xl font-semibold flex items-center">
          currently.
        </h2>
      </div>

      <div className="divide-y divide-dashed divide-border">
        {CURRENTLY.map((item) => (
          <div key={item.label} className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
              {item.label}
            </p>
            <h3 className="font-medium text-base text-foreground">
              {item.subject}
            </h3>
            {item.description && (
              <p className="text-sm text-muted-foreground mt-0.5">
                {item.description}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
