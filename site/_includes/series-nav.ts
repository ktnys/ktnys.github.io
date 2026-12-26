// Quarto supplies the published members in the contents page's reading order.
type Listing = { listing: string; items: string[] };
const output = Deno.env.get("QUARTO_PROJECT_OUTPUT_DIR") || "_site";

// A single-page preview may not have generated all listings or pages yet.
function read(path: string) {
  try {
    return Deno.readTextFileSync(output + path);
  } catch (error) {
    if (error instanceof Deno.errors.NotFound) return null;
    throw error;
  }
}

function postSlug(path: string) {
  const slug = path.match(/^\/posts\/([^/]+)\/index\.html$/)?.[1];
  if (!slug || slug === "." || slug === "..") throw new Error("Invalid post path: " + path);
  return encodeURIComponent(slug);
}

// Replace only the slot in title-block.html, including on incremental builds.
const slot = /(<nav class="series-nav" [^>]*data-series="([^"]+)">)[\s\S]*?<\/nav>/;
const listings: Listing[] = JSON.parse(read("/listings.json") ?? "[]");
for (const { listing, items } of listings) {
  const series = listing.match(/^\/series\/([^/]+)\/index\.html$/)?.[1];
  if (!series) continue;
  const slugs = items.map(postSlug);
  for (const [i, path] of items.entries()) {
    const html = read(path);
    if (!html) continue;
    const match = html.match(slot);
    if (!match || match[2] !== series) {
      console.warn(`Check series membership for ${path} in ${listing}`);
      continue;
    }
    const links = [
      match[1],
      i > 0 && `<a rel="prev" href="../${slugs[i-1]}/index.html">← Previous</a>`,
      `<a href="../../series/${encodeURIComponent(series)}/index.html">Series contents</a>`,
      i + 1 < items.length && `<a rel="next" href="../${slugs[i+1]}/index.html">Next →</a>`,
      "</nav>"
    ].filter(Boolean).join("\n");
    const updated = html.replace(slot, () => links);
    if (updated !== html) Deno.writeTextFileSync(output + path, updated);
  }
}
