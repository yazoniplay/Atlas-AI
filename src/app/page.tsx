import { siteConfig } from "@/config/site";

export default function HomePage() {
  return (
    <main className="grid min-h-dvh place-items-center">
      <h1 className="font-display text-5xl">{siteConfig.name}</h1>
    </main>
  );
}
