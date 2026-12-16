# yalda_admin

Admin panel and door check-in pages for the terasstudio Yalda reservation bot.

React 19 + Vite, Tailwind CSS 4 + shadcn/ui (Persian, RTL). It talks to the API (`yalda_api`) on `/api`.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173, proxies /api to http://localhost:4000
```

## Build

```bash
npm run build    # output in dist/, served by nginx in production
```

> This repo is a copy of the `web/` folder of the main project (pushed with `git subtree`).
> Make changes in the main project, not here.
