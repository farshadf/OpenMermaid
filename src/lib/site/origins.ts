function configuredOrigin(value: string | undefined): string | undefined {
  if (value === undefined || value.trim() === '') return undefined;
  return new URL(value).origin;
}

export const publicSiteOrigin = configuredOrigin(import.meta.env.PUBLIC_SITE_URL);
export const editorSiteOrigin =
  configuredOrigin(import.meta.env.PUBLIC_EDITOR_ORIGIN) ?? publicSiteOrigin;
// A canonical site URL alone must not move a portable preview to a different
// browser storage origin. Only split deployments need absolute navigation.
const splitOrigins = editorSiteOrigin !== publicSiteOrigin;

export function publicHref(path = '/'): string {
  return splitOrigins && publicSiteOrigin ? new URL(path, publicSiteOrigin).toString() : path;
}

export function editorHref(search = ''): string {
  const relative = `/editor/${search}`;
  return splitOrigins && editorSiteOrigin
    ? new URL(relative, editorSiteOrigin).toString()
    : relative;
}
