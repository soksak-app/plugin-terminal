// Reads the settings declaration of plugin.json (core docs/spec/settings.md): the pages hold sections, and each section holds items, of which
// the items with a key are the settings of the plugin.

/** The items with a key of the settings pages, by key. */
export function settingItems(settings) {
  return new Map(settings.flatMap((page) => page.sections.flatMap((section) => section.items
    .filter((item) => typeof item.key === "string")
    .map((item) => [item.key, item]))));
}

/** The default value of each setting key of the settings pages. */
export function settingDefaults(settings) {
  return Object.fromEntries([...settingItems(settings)].map(([key, item]) => [key, item.default]));
}
