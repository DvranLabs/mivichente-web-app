// The card a chat app shows when someone pastes the order link.
//
// `/{slug}/ordenar` answers people with a redirect to the web app, and that page
// is the same for every business: the business travels in the URL fragment, which
// never reaches the server. So the apps that build the card get a small page
// with the business's own name and photo instead.

/**
 * User agents of the apps that fetch a link to build its card. They are matched
 * by their own bot name, never by the app's name alone: the browsers inside
 * Instagram and Facebook ("Instagram 300.0", "FBAN/FBIOS") are people, and they
 * have to reach the menu. iMessage announces itself as facebookexternalhit.
 */
const PREVIEW_BOTS =
  /^WhatsApp\/|facebookexternalhit|Facebot|meta-externalagent|Twitterbot|TelegramBot|Slackbot|Discordbot|LinkedInBot|SkypeUriPreview/i;

export function isLinkPreviewBot(userAgent: string): boolean {
  return PREVIEW_BOTS.test(userAgent);
}

const GENERIC_IMAGE = "https://vichente.com/og-vichente.png";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export interface OrderPreview {
  name: string;
  slug: string;
  photo_url: string | null;
  is_demo: boolean;
  accepts_orders: boolean;
  business_services: unknown[];
}

/** The page the preview bots read. The link is for a person who lands on it by mistake. */
export function orderPreviewHtml(business: OrderPreview, orderUrl: string): string {
  const name = escapeHtml(business.name);
  // Same rule as the app: without orders or items, this link opens the profile.
  const canOrder = business.accepts_orders && business.business_services.length > 0;
  const title = canOrder ? `Pide en ${name}` : name;
  const description = canOrder
    ? `Ve los precios y arma tu pedido en ${name}, sin instalar nada.`
    : `Teléfono, horario y ubicación de ${name} en Vichente.`;
  const image = escapeHtml(business.photo_url ?? GENERIC_IMAGE);
  const url = escapeHtml(`https://vichente.com/${encodeURIComponent(business.slug)}/ordenar`);
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
${business.is_demo ? '<meta name="robots" content="noindex, nofollow">\n' : ""}<meta property="og:type" content="website">
<meta property="og:site_name" content="Vichente">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${image}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
</head>
<body><a href="${escapeHtml(orderUrl)}">${title}</a></body>
</html>
`;
}
