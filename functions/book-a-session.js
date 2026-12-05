export function onRequestGet({ request }) {
  const current = new URL(request.url);
  const destination = new URL("/", current);
  destination.search = current.search;
  destination.hash = "reservation-form";
  return Response.redirect(destination.toString(), 302);
}
