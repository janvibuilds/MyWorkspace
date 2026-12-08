import { ARTICLES } from "@/app/constants/data";
import ArticleCard from "@/components/ui/article-card";

const Writing = () => (
  <section id="writing">
    <div className="flex flex-col gap-1 border-b border-dashed border-border px-4 py-3">
      <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
        WRITING / NOTES
      </p>
      <h2 className="text-2xl font-semibold">
        {"Things I'm building and figuring out."}
      </h2>
      <p className="text-sm text-muted-foreground">
        Notes on products, engineering, Web3 and the details in between.
      </p>
    </div>
    <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2 lg:grid-cols-3">
      {ARTICLES.map((article) => (
        <ArticleCard key={article.title} article={article} />
      ))}
    </div>
  </section>
);

export default Writing;
