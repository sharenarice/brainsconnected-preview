# BrainsConnected preview

Static preview of [brainsconnected.com](https://brainsconnected.com). The built HTML in this folder is what a host serves. Do not upload it over the live site.

## How the pages are built

The host is a folder of files: GitHub Pages (`.nojekyll` is at the repo root) or a cPanel upload of this directory. There is no server runtime for the pages. `api/` is the only PHP, and it stays as it is.

Shared pieces live in `src/_includes/`:

- `header.html` — logo and the top of the page
- `nav.html` — the menu, used by the header
- `footer.html` — footer links, address, and social links
- `layout.html` — the document around every page

Page sources live in `src/pages/`. `npm run build` (`scripts/build.mjs`) stitches each source into the layout and writes finished HTML back to the same paths the host already serves (`index.html`, `team.html`, `museum/...`). A new page is one source file plus a rebuild. You do not copy the header or footer.

A static Node build is used instead of a template language such as Eleventy. Several museum scripts contain characters that a template engine would treat as its own syntax. The build only replaces `@@` tokens, then writes plain HTML.

## Add a page

1. Copy `src/pages/newsletter.html` to a new file under `src/pages/`. A file in a subfolder is served from that subfolder (`src/pages/museum/example.html` becomes `museum/example.html`).
2. Set `id` in the `@meta` block to one of `home`, `team`, `quizzes`, `museum`, `teach`, `resources`, `sponsors`, or `newsletter`. That id marks the current item in the menu. `team` also marks the About menu. Use `headerExtra: museum-header` on a museum exhibit.
3. Put the page `<title>` and any extra stylesheets in `@head`, the visible page in `@content`, and page scripts in `@after`.
4. Run `npm run build`. Open the new HTML file. The menu and footer update everywhere when you edit the include files, then rebuild.

```html
<!-- @meta
id: newsletter
bodyClass:
headerExtra:
footerClass: site-footer
footerNavClass: footer-nav
-->
<!-- @head -->
<title>Newsletter · BrainsConnected</title>
<link rel="stylesheet" href="assets/site.css">
<!-- @footer-extra -->
<!-- @content -->
<main id="main">
  <!-- page -->
</main>
<!-- @after -->
```

The menu is Home, About (Team), Discover (Quizzes, Museum, Teach), Resources, Sponsors, Newsletter, then a “Sign up for our free newsletter” button. About is the menu label; Team is the page under it. Newsletter and that button open the Kit list at https://brainsconnected.kit.com/c40ee1a7a9. Sponsors is a placeholder until real copy exists. Resources is the existing `resources.html`.

## Colors and type

Every brand color is named once in `assets/colors.css` (`--color-page-tan`, `--color-logo-coral`, and the rest). Styles and inline SVG use those names. `assets/bootstrap/bootstrap.min.css` is the vendor file and still contains its own values; do not edit it. `favicon.svg` keeps its own fills because a favicon is not styled by the page.

Type, spacing, and layout use `rem`, `em`, and `%`. Canvas drawing coordinates in the museum scripts stay in pixels because they are bitmap positions, not CSS.

## Commands

```bash
npm ci
npm run build          # write the HTML the host serves
npm run preview        # http://127.0.0.1:4173/
npm run check:colors   # no raw hex outside assets/colors.css
npm run check:links    # no broken internal links
npm run check          # build, then both checks
```

The built pages send `noindex, nofollow` so this preview is not indexed in place of the live site. That tag is in `src/_includes/layout.html`.
