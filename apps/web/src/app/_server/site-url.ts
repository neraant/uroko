export function getSiteUrl(): URL {
  const url = process.env.BETTER_AUTH_URL;
  if (!url) {
    throw new Error("BETTER_AUTH_URL is not set. The build needs it for the addresses of the public pages.");
  }
  return new URL(url);
}
