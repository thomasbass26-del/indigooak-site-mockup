# IndigoOak Christie's International Real Estate: website

Pre-launch build of the statewide site, plus the first design mockup at `/mockup/`.

- **Stack:** Astro static site, content in `src/content` (regions, offices, communities, journal, verification register), Decap CMS editor at `/admin/`.
- **Deploy:** every push to `main` builds and publishes to GitHub Pages through `.github/workflows/deploy.yml`.
- **Rules:** nothing on the site is invented. Every fact points at a record in `src/content/sources`, shown on the Verification register page. Outlined boxes mark content still needed from IndigoOak.
- **Media:** `public/media` holds web-sized copies of photography and video owned by the brokerage or licensed stock, reviewed for third-party branding before use.

```sh
npm install
npm run dev      # local preview
npm run build    # output in dist/
```
