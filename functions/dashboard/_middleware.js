export function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const route = url.pathname.slice("/dashboard/".length);
  if (!["GET", "HEAD"].includes(request.method) ||
      !url.pathname.startsWith("/dashboard/") ||
      !route || /^(assets|images|src|public)(\/|$)/.test(route) ||
      /\.[^/]+\/?$/.test(route) ||
      /^(login|signup)\/?$/.test(route) ||
      !request.headers.get("Accept")?.includes("text/html")) {
    return next();
  }

  return env.ASSETS.fetch(new Request(new URL("/dashboard/", url), request));
}
