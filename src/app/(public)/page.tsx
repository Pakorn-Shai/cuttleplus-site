import { SketchScenes } from "@/components/public/sketch-scenes";
import { listArticleCards } from "@/core/content/repository";
import { getSiteSettings } from "@/core/site/settings";
import { publicNavigation } from "@/core/site/sections";

export default async function HomePage() {
  const [settings, articles] = await Promise.all([
    getSiteSettings(), listArticleCards({ query: "", category: "", series: "", page: 1 }),
  ]);
  return <SketchScenes siteName={settings.siteName} destinations={publicNavigation()} cards={articles.cards.slice(0, 3)} />;
}
