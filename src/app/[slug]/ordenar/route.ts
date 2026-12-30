import { NextResponse } from "next/server";
import { isLinkPreviewBot, orderPreviewHtml } from "../../../lib/link-preview";
import { logScan } from "../../../lib/log-scan";
import { getMenuBySlug, resolveSlugFromHistory } from "../../../lib/menu-de-mesa";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ slug: string }>;
}

export async function GET(request: Request, { params }: Context) {
  const { slug } = await params;
  let business = await getMenuBySlug(slug);

  if (!business) {
    const currentSlug = await resolveSlugFromHistory(slug);
    if (currentSlug) business = await getMenuBySlug(currentSlug);
  }

  if (!business) {
    return new Response("Negocio no encontrado", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  // The order menu, not the business profile: whoever opens this link already
  // chose the business and comes to order.
  const orderUrl = `https://app.vichente.com/#/${encodeURIComponent(business.slug)}/ordenar`;
  const userAgent = request.headers.get("user-agent") ?? "";

  // Before the scan is logged: building a card is not a visit.
  if (isLinkPreviewBot(userAgent)) {
    return new Response(orderPreviewHtml(business, orderUrl), {
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  // Like the table menu, a visit only counts when it carries `?src=`. The bare
  // link is handed out on its own, and counting it would mix every visit with
  // the clicks being measured. The app's share button sends `src=share`.
  const src = new URL(request.url).searchParams.get("src");
  if (src) {
    await logScan(src, userAgent, {
      business_id: business.id,
      slug_at_scan: slug,
    });
  }

  // This link is printed: the destination has to be able to change without a
  // 308 staying in the customer's browser forever.
  return NextResponse.redirect(orderUrl, {
    status: 307,
    headers: { "Cache-Control": "no-store" },
  });
}
