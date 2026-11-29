# owenferg.com

Owen Ferguson’s portfolio of web cartography, development, and design. On the opening map, each red shape is a U.S. county. Together they spell the site’s domain name.

![TypeScript, Vite, D3 Geo, and TopoJSON](assets/readme/stack.svg)

**[Visit the portfolio](https://owenferg.com/)** · [Explore the maps](#explore-the-maps) · [Run locally](#run-locally) · [Edit the portfolio](#edit-the-portfolio)

[![The portfolio homepage, with owenferg.com spelled in red counties above Owen Ferguson’s introduction](assets/readme/portfolio.png)](https://owenferg.com/)

<details>
<summary>Watch the map picker in action</summary>

![The map picker cycles through the domain lettering, population change, music artists, and household income. Hovering over Texas reveals its artist count and top three artists.](assets/readme/map-tour.gif)

</details>

## Explore the maps

Use the arrows below the map to change views. Hover over a county or state, or tap it on a touch screen, to inspect it.

| View | What to look for |
| --- | --- |
| Domain lettering | The letters follow county boundaries across the contiguous U.S. Hover over a letter to identify one of the counties that forms it. |
| Population change | Compare county population estimates from 2020 and 2024. Purple shows larger declines, yellow shows larger gains, and the tooltip gives the percentage change. |
| Music artists | States are shaded by the number of distinct artists in Owen’s Last.fm library mapped to each state of origin. Select a state to see up to three top artists and their play counts. |
| Household income | The map groups counties by their 2024 median household income. The legend shows the dollar ranges, and the tooltip gives the county estimate. |

Below the maps, **View my projects** leads to selected work, including interface design for USGS Western Migrations, wildfire camera coverage analysis in the Pacific Northwest, and a map of Mesoamerican languages. The portfolio also links to Owen’s résumé and contact details.

## Run locally

Install Git and Node.js with npm. Node 22.12 or later in the 22.x series matches the major version used in CI and satisfies Vite’s requirements. The map data ships with the repository, so you can explore all four views without API credentials.

```sh
git clone https://github.com/owenferg/owenferg.com.git
cd owenferg.com
npm ci
npm run dev
```

Open the local URL printed by Vite. To inspect the production build, run `npm run build` followed by `npm run preview`.

### Available scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server with live updates. |
| `npm run typecheck` | Check the TypeScript source without emitting files. |
| `npm run test:data:lastfm` | Run the Node.js tests for artist lookup, state matching, caching, and aggregation. |
| `npm run build` | Type-check the site and create the production files in `dist/`. |
| `npm run preview` | Serve the contents of a production build locally. |
| `npm run data:generate` | Download U.S. Census boundaries, population estimates, and income estimates. Rebuild the county geometry and statistics. |
| `npm run data:lastfm` | Refresh the state artist counts from Last.fm and MusicBrainz. Requires `LASTFM_API_KEY` in the shell environment. |

## Edit the portfolio

The page uses HTML, CSS, and TypeScript. D3 Geo projects the map into SVG paths. TopoJSON Client merges county shapes into state outlines for the music view. Both geographies use the same checked-in boundary data.

| File or directory | What to change |
| --- | --- |
| [index.html](index.html) | Edit the introduction, selected projects, contact links, or map controls. |
| [src/styles.css](src/styles.css) | Adjust the Antic Slab typography, map theme colors, responsive layout, or reduced-motion styles. |
| [src/main.ts](src/main.ts) | Change the map sequence, classification thresholds, legend labels, or tooltip text. |
| [src/map/county-svg-renderer.ts](src/map/county-svg-renderer.ts) | Adjust the projections, Alaska and Hawaii inset placement, or pointer interactions. |
| [src/data/](src/data/) | Edit `domain-counties.json` to change the lettering. Its entries are five-digit county FIPS codes. The other JSON files hold generated map data. |
| [scripts/](scripts/) | Maintain the data generators, artist-origin overrides, and Last.fm tests. |
| [public/resume/](public/resume/) | Replace the downloadable résumé PDF. Update its link in `index.html` if the filename changes. |

For a music data update, the generator reads the API key from the environment and caches artist lookups between runs. Review ambiguous matches in `.cache/lastfm-state-artists/unresolved-report.json`, update [the artist overrides](scripts/lastfm-artist-overrides.json), and rerun the generator.

## Contributing

Create a branch for your change. For map or layout edits, try the affected views at desktop and mobile widths. Run `npm run build` before opening a pull request, and run `npm run test:data:lastfm` when changing the music data pipeline. The [CI workflow](.github/workflows/ci.yml) installs dependencies and builds the site on pull requests and pushes to `main`.

---

[Email Owen](mailto:owen@owenferg.com) · [GitHub](https://github.com/owenferg) · [Résumé (PDF)](public/resume/owen-ferguson-resume.pdf)
