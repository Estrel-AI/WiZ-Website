/** Same anchor format the solutions repository uses for industry pages. */
export const industrySlug = (shortName: string) =>
  shortName.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
