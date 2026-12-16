# Patrick Barfoot — Filmmaker | Editor | Instructor

Static filmmaking portfolio. The published website is in `docs/` and has no server-side dependencies.

## Publish using GitHub Pages

In repository Settings → Pages, choose Deploy from a branch, `main`, and `/docs`. The project site can be previewed at its GitHub Pages URL before making any custom-domain changes.

The intended public domain is patrickbarfoot.com. Verify its ownership in GitHub, configure the repository's custom domain, then update only the web DNS records at the existing DNS provider. Enable HTTPS once GitHub provisions the certificate.

## Updating the site

Deploy the contents of the verified static website build into `docs/`. Keep `.nojekyll` and the custom-domain configuration (once established). The website loads external video players only when a film is selected. The existing video-host embedding permissions must permit the published domain.
