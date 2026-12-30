export const RETURN_PATH_PARAM = "next";
export const SIGN_IN_PATH = "/sign-in";

const BASE_URL = "http://localhost";

export function toReturnPath(value: string | null | undefined): string | null {
  if (!value?.startsWith("/") || !URL.canParse(value, BASE_URL)) {
    return null;
  }
  const { origin, pathname, search, hash } = new URL(value, BASE_URL);
  // `/.//example.com` turns into `//example.com`, which a browser opens as another site.
  const isScreen = origin === BASE_URL && !pathname.startsWith("//") && !pathname.startsWith("/api/");
  return isScreen && pathname !== "/" ? `${pathname}${search}${hash}` : null;
}

export function withReturnPath(path: string, returnPath: string | null | undefined): string {
  const next = toReturnPath(returnPath);
  if (!next) {
    return path;
  }
  return `${path}${path.includes("?") ? "&" : "?"}${new URLSearchParams({ [RETURN_PATH_PARAM]: next }).toString()}`;
}

export function createConfirmedPath(returnPath: string | null | undefined): string {
  return withReturnPath(`${SIGN_IN_PATH}?confirmed=1`, returnPath);
}

export const GOOGLE_PROVIDER = "google";
export const PROVIDER_PARAM = "provider";

export function createGoogleFailurePath(path: string, returnPath: string | null | undefined): string {
  return withReturnPath(`${path}?${PROVIDER_PARAM}=${GOOGLE_PROVIDER}`, returnPath);
}
