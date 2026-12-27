# DWI-INC website

David Winkler International – Next Generation Open Source Coding Project. An independent project by David Winkler in Innsbruck, Austria.

Open `index.html` in your browser. `software.html` presents all apps in a responsive directory with search, category, collection, and operating-system filters, plus featured or alphabetical sorting. All 13 apps have a standalone product page in `Products/` with an overview, features, and downloads. Shared styles, scripts, assets, and installers stay in their existing locations. Freo, SolidWork, and Cloudy also have screenshots from their project documentation.

The directory labels Freo and SolidWork under DWI; Quill, Melora, Times, LBrowser, Keepy, Cloudy, Ghosty, and Calcium under Open Apps; and Wired Paper, Wired Grid, and Wired Slides under Wired Office. Open Apps is the site name for the apps in the [Replace-Big-Tech-Apps](https://github.com/Replace-Big-Tech-Apps) GitHub organization, plus Melora, whose repository is under 999david7; the GitHub links still use the organization's real name. The homepage links to every app and to each collection in the directory.

All installer links in the directory and product pages open the German safety notice in `download.html`. Only the final button starts the download. Static links use fragment IDs and work without JavaScript. The update script regenerates the matching destinations in the same pass. Live Freo and SolidWork releases use validated repository paths in `releases.js`.

## Design and motion

Every page shares `styles.css`: near-black surfaces, hairline borders and white type. Color comes from the app icons, and each product page takes a quiet accent from its icon. The homepage has one light band (`.daylight`) in the grey, black and yellow of the Cloudy window.

- **Type:** Inter for everything, plus Instrument Serif italic for the contact address. Both fonts are self-hosted in `assets/fonts/` under the SIL Open Font License (see `assets/fonts/LICENSE.txt`), so the site makes no requests to Google Fonts or any other font service.
- **3D hero (`home.js`):** a polished chrome ribbon modeled on the logo, rendered with WebGL. Visitors can drag it to rotate it. Below it, a dock links to all 13 apps.
- **Browser demos (`demos.js`, `demos.css`):** a parametric bracket for SolidWork, Math Notes for Calcium and a world clock with daylight for Times. They appear on the homepage and on the matching product page. They are labeled as demos, run locally and store or send nothing. Typed calculations go through a small parser and are never executed as code. If you change a demo's markup, change it in both places.
- **The Bond Case (`case.js`):** a CSS 3D suitcase that opens. `data-case="full"` on the hardware page also lets visitors rotate it and press the placeholder gadgets.
- **Operating system (`script.js`):** the browser's user agent is read locally to point the homepage button, and the download list on product pages, at the visitor's system. Phones and tablets get the neutral version.
- **Particle scene (`script.js`):** a subtle field of monochrome particles that changes shape between sections. Sections choose the shape with `data-scene="mobius|knot|galaxy|sphere|cube|ring|helix|wave"`, with optional `data-scene-x`, `data-scene-scale` and `data-scene-alpha`. Product pages tint it through the `--tone-*` variables.
- **Motion:** word-by-word headline reveals (`data-split`), scroll reveals (`data-reveal`), a scroll-lit open-source statement, page transitions, and animated catalog filtering.

Without WebGL or JavaScript the pages stay fully readable and the demos are hidden. `prefers-reduced-motion` turns the animations off.

`assets/logo-mark.webp` is the small web version of `Logo.png`. `assets/og.png` is the preview image for shared links, and `assets/favicon.png` and `assets/apple-touch-icon.png` are the browser icons. Canonical and preview URLs use `https://www.dwi-inc.net/`.

When you add an app or a new platform, also update the homepage dock and collection list, and the "Free and open source, for …" line on its product page. The update script doesn't change those.

## Nutzungsbedingungen

`nutzungsbedingungen.html` displays the supplied terms and links to the downloadable source file, `nutzungsbedingungen.md`. Every page links to the terms, operator information and `datenschutz.html` in its footer. Review privacy disclosures when hosting, email, API requests or logging settings change. Keep both versions in sync. Before publishing, verify the operator disclosures, privacy information, permissions for a minor and the legal requirements for any public offer of commissioned work in Austria.

## Official app logos

App icons in `assets/` were exported from the installed app bundles. The product pages and directory use those icons with letter fallbacks.

## Downloads on GitHub Pages

The directory and product pages list available installers for all 13 apps. The menus and links work without JavaScript, including in a GitHub Pages project subdirectory.

| Software | Repository | Downloads |
| --- | --- | --- |
| Freo | [999david7/freo](https://github.com/999david7/freo) | macOS DMGs; Windows x64/ARM64/32-bit setup; Linux DEB, RPM, and AppImage (x64 and ARM64) |
| SolidWork | [DWI-INC/SolidWork](https://github.com/DWI-INC/SolidWork) | macOS DMGs; Windows x64/ARM64/32-bit setup; Linux DEB, RPM, and AppImage (x64 and ARM64) |
| Melora | [999david7/Melora](https://github.com/999david7/Melora) | macOS DMGs; Windows ZIP and Linux TAR.GZ archives |
| Quill | [Replace-Big-Tech-Apps/Quill](https://github.com/Replace-Big-Tech-Apps/Quill) | macOS universal DMG |
| Times | [Replace-Big-Tech-Apps/Times](https://github.com/Replace-Big-Tech-Apps/Times) | macOS DMG |
| LBrowser | [Replace-Big-Tech-Apps/LBrowser](https://github.com/Replace-Big-Tech-Apps/LBrowser) | macOS DMG |
| Calcium | [Replace-Big-Tech-Apps/Calcium](https://github.com/Replace-Big-Tech-Apps/Calcium) | macOS DMG |
| Wired Paper, Wired Grid, Wired Slides | [Wired Office](https://github.com/Wired-Office) | macOS DMG, Windows x64 installer, Linux x64 DEB and AppImage |
| Keepy | [Replace-Big-Tech-Apps/Keepy](https://github.com/Replace-Big-Tech-Apps/Keepy) | Local macOS 15+ DMG for Apple silicon and Intel |
| Cloudy | [Replace-Big-Tech-Apps/Cloudy](https://github.com/Replace-Big-Tech-Apps/Cloudy) | Local macOS 14+ DMG for Apple silicon |
| Ghosty | [Replace-Big-Tech-Apps/Ghosty](https://github.com/Replace-Big-Tech-Apps/Ghosty) | Local macOS 13+ DMG for Apple silicon and Intel |

Melora's Windows and Linux downloads are labeled as archives because those releases do not include setup installers. Each product page also links to its release notes and full asset list.

After publishing a new app release, refresh the static links, versions, and file sizes with Python 3 (no dependencies):

```sh
python3 scripts/update-downloads.py
```

The updater reads public GitHub release metadata and requires internet access. It uses the installers in `downloads/` for Keepy, Cloudy, and Ghosty until their repositories publish installable releases.

For GitHub Pages, publish this directory's static files, including `downloads/`. The other apps' installers are served by GitHub Releases. This local directory does not currently have a Git remote or deployment configuration.

## Notes

- Contact address `hello@dwi-inc.net` is a placeholder. Verify or change it before publishing.
- Product descriptions are example marketing copy and should be reviewed before launch.
- Static HTML, CSS, and JS; no dependencies or build system required.

## Software catalog

`software.css` and `software.js` contain the catalog-specific design and interactions. The homepage and product pages use the existing shared styles. The directory uses a responsive list with collapsible filters. Search, category, collection, and operating-system filters combine. Reset restores all apps. `software.html?platform=macos|windows|linux` and `?collection=dwi|open-apps|wired-office` open it filtered.

Product pages and download disclosures remain available without JavaScript. Installer links retain the `downloads:<product>` markers used by `scripts/update-downloads.py`. With JavaScript enabled, operating-system labels and filtering are derived from the current download links.

## Freo and SolidWork releases

Freo's source and releases are at https://github.com/999david7/freo; SolidWork's are at https://github.com/DWI-INC/SolidWork. `releases.js` checks the public latest-release API when the catalog or a Freo/SolidWork product page loads and displays available DMG, Windows setup/MSI, and Linux DEB/RPM/AppImage assets. The catalog updates its platform labels and filters after releases load. Drafts, prereleases, source archives, and empty files are excluded. No GitHub credentials are needed in the browser.

The static download updater uses the same repositories. When no release is published, the pages link to the repository/releases instead of offering old installers. Rate limits, timeouts, or offline use preserve the static content; run `python3 scripts/update-downloads.py` to refresh that fallback after a release.

## About

`about.html` explains the project name, history, funding, collections and [Bean4U](https://bean4u.dwi-inc.net/).

## Hardware

`hardware.html` presents DWI hardware projects, starting with [The Bond Case](https://github.com/DWI-INC/The-Bond-Case). The shared header and footer link to Hardware from every page. `hardware.css` styles the responsive project listing. The case is a concept. Snowflake lights are listed as a future project.
