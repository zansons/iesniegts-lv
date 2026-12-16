/* Klienta portāla konfigurācija (publiska, bez noslēpumiem).
 * Parauga vērtības: Iesniegts Supabase projekts vēl nav izveidots. Kad tas ir izveidots, šeit
 * ieraksta projekta URL un publicējamo (publishable) atslēgu, un ar tools/inject-csp.py projekta hostu meta CSP,
 * lapās (index.html, en.html, ru.html, portals/index.html). Kamēr vērtības ir paraugi,
 * portāls rāda "vēl nav pieejams" un pieteikuma forma strādā kā līdz šim (Web3Forms). */
window.PORTAL_CONFIG = {
  supabaseUrl: "https://YOUR-PROJECT-REF.supabase.co",
  publishableKey: "REPLACE_ME",
  infoEmail: "info@iesniegts.lv"
};
