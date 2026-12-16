/* Klienta portāla konfigurācija (publiska, bez noslēpumiem).
 * Šeit ir ierakstīts produkcijas projekts iesniegts-portal (https://iesniegts.lv).
 * Projekta hostu meta CSP lapās (index.html, en.html, ru.html, portals/index.html) ieraksta
 * tools/inject-csp.py. Ja vērtības ir paraugi, portāls rāda "vēl nav pieejams" un
 * pieteikuma forma strādā kā līdz šim (Web3Forms). */
window.PORTAL_CONFIG = {
  supabaseUrl: "https://dzykombteikgltwxrutd.supabase.co",
  publishableKey: "sb_publishable_N4NWOXrmISAj8kSBoyXMaw_j_ZF9Msd",
  infoEmail: "info@iesniegts.lv"
};
