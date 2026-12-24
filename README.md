# mira-site

The website of Mira, served at [getmira.cv](https://getmira.cv) by GitHub Pages. It is a static page in English (`/`) and Chinese (`/zh/`), rendered by `build.ts`.

## Build

Requires [Bun](https://bun.sh) 1.4.4.

```sh
bun install --frozen-lockfile
bun run build
```

The output is in `dist/`. All links are root-relative, so serve it from the root of a domain:

```sh
python3 -m http.server -d dist
```

## Refresh data from Mira

The build does not need the Mira repository. Theme colors and names (`data/themes.json`) and the app icon (`public/icon.svg`) are copies. To update them from a Mira checkout:

```sh
MIRA_DIR=/path/to/mira bun run refresh
```

The screenshots in `public/shots/` are captured from the desktop UI with its built-in sample data. This needs a Mira checkout with its dependencies installed, and Chromium for Playwright:

```sh
bunx playwright install chromium
MIRA_DIR=/path/to/mira bun run capture
```

## Deploy

`.github/workflows/pages.yml` builds every pull request and deploys every push to `main`.

Once, in the repository settings under Pages: set the source to **GitHub Actions**, enter `getmira.cv` as the custom domain, and turn on **Enforce HTTPS** when it becomes available. With a custom Actions workflow GitHub ignores the `CNAME` file in the output, so the domain must be entered in the settings.

GitHub Pages cannot set custom response headers. The site is therefore served without these:

- `Content-Security-Policy: default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`

## DNS

Records for the apex domain, from [GitHub's documentation](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Remove any default records of the DNS provider first, and do not use a wildcard record.

| Type | Name | Value |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| AAAA | `@` | `2606:50c0:8000::153` |
| AAAA | `@` | `2606:50c0:8001::153` |
| AAAA | `@` | `2606:50c0:8002::153` |
| AAAA | `@` | `2606:50c0:8003::153` |
| CNAME (optional, recommended) | `www` | `<owner>.github.io` |

## License

[MIT](LICENSE). The Funnel Display font in `public/fonts/` is under the [SIL Open Font License](public/fonts/OFL.txt).
