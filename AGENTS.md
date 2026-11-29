# House rules

This is a static preview. Never deploy it and never change the live site at https://brainsconnected.com.

Before every change:

1. `npm run build`
2. `npm run check:links` (it rebuilds nothing; run the build first). `npm run check` does both, plus the color check.

Use the shared includes in `src/_includes/` (`header.html`, `nav.html`, `footer.html`). A new page is a file in `src/pages/` that the build pulls those includes into. Do not paste a header, menu, or footer into a page.

Name colors from `assets/colors.css`. Do not add raw hex or rgb colors anywhere else.

Use relative units (`rem`, `em`, `%`) for type, spacing, and layout.

Open a pull request for the work. Do not upload the folder onto the live host.
