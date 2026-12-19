# Videography portfolio (source for merge)

Copied from the videography section of the andrea-portfolio-main project, kept
in its own folder so it can be merged into this repo's structure later instead
of overwriting anything already here.

## What's included

- `andrea-website/index.html`, `archive.html`, `project.html` — the videography
  pages (home slideshow, project index, project detail).
- `andrea-website/css/style.css`, `andrea-website/js/*` — the shared front-end
  engine these pages depend on (`main.js`, `sanity-client.js`, `sanity-config.js`,
  `data.js`). In the source project these same files are also used by a separate
  photography section, so they were not split further.
- `andrea-website/public/faicon-site.jpg` — site favicon.
- `studio/schemaTypes/index.js` — the Sanity schema index from the source
  project's Studio.

## Known gap

`studio/schemaTypes/index.js` imports `../andrea-data-base/schemaTypes/project`,
`./blockContent`, `./category`, `./post`, and `./author` — none of those files
exist in the source project as copied, so this schema index won't run as-is.
Define those schema files (or point the imports at this repo's existing
`studio/schemaTypes/album.js` / `photo.js` equivalents) when merging.
