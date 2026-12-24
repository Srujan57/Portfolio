# Srujan Shedimane — portfolio

Plain HTML, CSS and JavaScript. No framework, no bundler, no runtime dependencies.

```
npm start          # http://localhost:5173 (localhost only)
npm run start:lan  # also reachable from your phone on the same Wi-Fi
npm run build      # copies the site into dist/ (what Vercel serves)
```

## Layout
- `index.html` Home: hero (live CASCADE network), experience timeline, contact
- `projects.html` selected work (TransferIQ, CASCADE, IRIS), more projects, toolkit
- `about.html` portrait and facts, interests, involvement
- `js/` one small script per feature; every page works without JavaScript
- `data/cascade.json` generated from CASCADE's saved results:
  `node scripts/make-cascade-data.mjs <path-to-CASCADE-repo>`
- `img/locker/*.svg` the interest illustrations on the About page (self-contained SVGs)

## Security and compatibility
- `vercel.json` sends a strict Content Security Policy (scripts, styles, images, fonts only from the
  site itself), plus `X-Frame-Options`, `nosniff`, `Referrer-Policy` and `Permissions-Policy`.
  `npm start` sends the same headers, so a policy break shows up locally.
  Because of that policy there are **no inline scripts or inline `style` attributes**: keep it that way.
- No third-party requests (system fonts only), no cookies, no analytics.
- Plain CSS colors (no `color-mix`), touch targets of at least 44 px, `prefers-reduced-motion` and
  light/dark themes respected, animations run only on demand or from scroll and pause off-screen.
