import PlaylistClient from "./PlaylistClient";

export function generateStaticParams() {
  const staticIds = [{ id: "liked" }, { id: "uploads" }];
  for (let i = 1; i <= 50; i++) {
    staticIds.push({ id: String(i) });
  }
  return staticIds;
}

export default function PlaylistPage() {
  return <PlaylistClient />;
}