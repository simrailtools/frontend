/**
 * A page of items as returned by paginated routes of the REST api.
 */
type CursorPage<T> = {
  items: T[];
  nextCursor?: string;
};

/**
 * Loads all items of a paginated route by following the next cursor of each page until no more pages are available.
 * @param loadPage loader for a single page, called with the cursor of the page to load (undefined for the first page).
 */
export const fetchAllPages = async <T>(loadPage: (cursor: string | undefined) => Promise<CursorPage<T>>) => {
  const items: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await loadPage(cursor);
    items.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);

  return items;
};
