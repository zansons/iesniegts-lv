#!/usr/bin/env python3
"""Write the Iesniegts Supabase host into the meta CSP tags and portals/config.js.

GitHub Pages has no build step and ignores _headers, so the CSP lives in <meta> tags and the
committed portals/config.js must hold the public URL and publishable key.

Usage:
  tools/inject-csp.py <project-ref> <sb_publishable_key>   configure the portal
  tools/inject-csp.py --off                               back to placeholders (portal shows "not available",
                                                          form uses Web3Forms)
The publishable key is public by design. Never pass a secret or service role key.
"""
import pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = ["index.html", "en.html", "ru.html", "portals/index.html"]
HOST_RE = re.compile(r"https://(?:PORTAL_SUPABASE_HOST|[a-z0-9]{8,40}\.supabase\.co)")

def main(argv):
    if argv == ["--off"]:
        ref, key = None, None
    elif len(argv) == 2 and re.fullmatch(r"[a-z0-9]{8,40}", argv[0]) and re.fullmatch(r"sb_publishable_[A-Za-z0-9_-]{10,200}", argv[1]):
        ref, key = argv
    else:
        print(__doc__); return 2
    host = f"https://{ref}.supabase.co" if ref else "https://PORTAL_SUPABASE_HOST"
    for f in PAGES:
        p = ROOT / f; s = p.read_text(encoding="utf-8")
        # remove any previous Supabase host or placeholder, then add the new host right after connect-src 'self'
        s2 = s.replace(" https://PORTAL_SUPABASE_HOST", "")
        s2 = re.sub(r" https://[a-z0-9]{8,40}\.supabase\.co", "", s2)
        if ref:
            assert s2.count("connect-src 'self'") == 1, f
            s2 = s2.replace("connect-src 'self'", "connect-src 'self' " + host, 1)
        p.write_text(s2, encoding="utf-8")
    cfg = ROOT / "portals/config.js"; c = cfg.read_text(encoding="utf-8")
    url = host if ref else "https://YOUR-PROJECT-REF.supabase.co"
    c = re.sub(r'supabaseUrl: "[^"]*"', f'supabaseUrl: "{url}"', c)
    c = re.sub(r'publishableKey: "[^"]*"', f'publishableKey: "{key or "REPLACE_ME"}"', c)
    cfg.write_text(c, encoding="utf-8")
    print("portal configured for" if ref else "portal switched off (placeholders)", host if ref else "")
    return 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
