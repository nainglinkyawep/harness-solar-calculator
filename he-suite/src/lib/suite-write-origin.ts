export function allowSuiteWrite(request: Request) {
  const site = (request.headers.get("sec-fetch-site") || "").trim().toLowerCase();
  if (site) {
    return site === "same-origin" || site === "none";
  }
  const origin = request.headers.get("origin");
  return Boolean(origin) && origin !== "null";
}
