/** The fan wiki's search, which goes straight to the page with that name. A link only: nothing is copied from there. */
export const wikiUrl = (name: string) =>
  `https://spiritislandwiki.com/index.php?search=${encodeURIComponent(name.replaceAll('’', "'"))}`
