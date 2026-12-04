# Left out of the current site

What the previous version of owenferg.com had, and other things worth adding, that this version doesn't include yet.

## From the previous site

### Header and links
- **Resume download** (`public/resume/owen-ferguson-resume.pdf`). The file is still in the repo; the site doesn't link to it.
- **"music"** in the list of things I do.
- **Old tagline wording**: "web cartographer, developer, and designer" and "work with me". The header now follows the mockup ("web cartography // GIS // design", "contact").

### Interactive county map (the old homepage)
- The full-screen US county map with previous/next buttons cycling through four maps:
  - **personal**: counties highlighted in red to spell out my domain name
  - **growth**: county population change, 2020–2024 (Census Population Estimates Program)
  - **music**: artists from each state (Last.fm and MusicBrainz)
  - **income**: median household income by county, 2024 (Census SAIPE)
- Its legend, source credits, county and state hover tooltips, and the scroll-to-reveal transition into the project list.
- The code and data are still in the repo, unused: `src/map/`, `src/data/`, `scripts/generate-county-data.mjs`, `scripts/*lastfm*`. Delete them, or bring the map back as its own page or card.

### Project details
- **GIUM**: the "best in show, CaGIS 2025 map design competition" award and its link.
- **USGS Western Migrations**: the "read about my contributions" link to the UO College of Arts and Sciences article.
- **OWDCIC**: the "learn more about OHAZ" link and the "view bulk-viewshed-analysis" link.
- **Mesoamerican languages**: the "view the map in context" link to Invisible No More's interpreters page.
- **arrowhead-tools**: the ArcGIS Pro toolbox for GIUM. It had no visual, so it has no card.
- **What I did on each project**: the old descriptions said what I did ("designed desktop & mobile ui/ux", "leading development"). The new ones only describe the apps.

## Projects not on the site yet

- **dialectinator** (dialectinator.vercel.app): a dialect quiz that predicts where you're from, with a live probability map. Still a work in progress, private repo.
- **vancouver-voxcity**: a 3D voxel model of downtown Vancouver built from open data. Local only.
- **video2geog**: plays a video across map polygons (e.g. US counties). Local only; would make a good hover clip.
- **TNMGet / oGet**: a macOS bulk downloader for USGS's The National Map.
- **twitter-code / reddit-code**: x.com and Reddit reskinned as VS Code.
- **krillion-reskin**: a UI overhaul userstyle for krillion.io.
- **tagium** (tagium.app): an audio metadata editor (fork of `flamboh/tagium`).
- **cat-detect**: a backyard camera that recognises cats and other visitors. Private, no visual yet.

Adding any of these means changing the grid: there are exactly nine cards for 3 x 3 (2 x 5 in portrait).

## Known gaps in this version

- **Touch screens** never see the card names and descriptions, since they only appear on mouse hover or keyboard focus.
- **Phones**: the page doesn't scroll, so cards are small and the card text is tiny.
- **Clip posters**: the still image on most map cards (the clip's first frame) includes the recorded mouse cursor.
- **USGS clip** includes the USGS banner and footer, which the other cards crop out.
- **Header fonts**: the header text is fitted to Times New Roman. Visitors without it get Tinos, which is close but not exact.
