function trimTrailingSlash(value: string) {
  return value.endsWith("/") ? value.slice(0, -1) : value;
}

export function getAppUrl() {
  const configured = process.env.APP_URL ?? process.env.NEXTAUTH_URL;

  if (configured) {
    return trimTrailingSlash(
      configured.startsWith("http") ? configured : `https://${configured}`
    );
  }

  return "http://localhost:3000";
}
