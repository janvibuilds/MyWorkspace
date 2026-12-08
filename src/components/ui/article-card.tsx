import Image from "next/image";
import { ArrowRight } from "lucide-react";
import type { Article } from "@/app/constants/data";

interface ArticleCardProps {
  article: Article;
}

export default function ArticleCard({ article }: ArticleCardProps) {
  return (
    <article className="group relative flex flex-col h-full rounded-[var(--radius)] border border-border bg-muted/40 transition-colors duration-300 hover:border-border-hover focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-link">
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        <Image
          src={article.image}
          alt={article.alt}
          fill
          sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-105 motion-reduce:transition-none"
        />
        <span className="absolute top-3 left-3 rounded-[var(--radius)] border border-border bg-background/80 px-2 py-1 text-[10px] font-medium uppercase tracking-widest text-foreground backdrop-blur-sm">
          {article.category}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <h3 className="text-base font-medium leading-snug">{article.title}</h3>
        <p className="text-sm text-muted-foreground">{article.description}</p>
      </div>
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-dashed border-border px-4 py-3">
        <a
          href={article.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Read article: ${article.title}`}
          className="link flex items-center gap-1.5 text-sm after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
        >
          Read article
          <ArrowRight
            aria-hidden="true"
            className="w-4 h-4 transition-transform duration-300 motion-safe:group-hover:translate-x-1 motion-reduce:transition-none"
          />
        </a>
        <time
          dateTime={article.isoDate}
          className="text-xs text-muted-foreground"
        >
          {article.date}
        </time>
      </div>
    </article>
  );
}
