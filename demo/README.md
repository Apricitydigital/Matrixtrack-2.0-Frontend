# Matrix Track 2.0 — Demo site

A clickable demo of **Matrix Track 2.0** for Municipal Commissioners and ULB officers.
It is made by Human Matrix Securite (HMS), Indore. Software brand: **Apricity Digital**.

In about two minutes, a visitor can see:

- the whole city on one screen,
- the photo, place and time behind every number,
- what needs fixing today.

> **Everything here is demo data** for a fictional city, "Demo Nagar Nigam".
> This site is separate from the real product and never connects to it.

## Run it on your computer

You need [Node.js](https://nodejs.org) (LTS version) installed.

```bash
npm install     # first time only: downloads what the site needs
npm run dev     # starts the site
```

Then open **http://localhost:5173** in your browser. Login and data go through the Next app's `/api/demo/*` routes,
so also run `npm run dev` in the repo root (port 3000), with the backend reachable.
Demo logins are backend users; see `Matrixtrack-2.0-Backend/docs/DEMO_LOGIN_BACKEND.md`.

Run `npm install` first. `npm run dev` will not work without it.

## Other commands

| Command             | What it does                                           |
| ------------------- | ------------------------------------------------------ |
| `npm run build`     | Checks the code and makes the final site in `../public/demo/` |
| `npm run typecheck` | Checks the code for mistakes                           |
| `npm run preview`   | Shows the built site locally                           |
| `npm run data`      | Rebuilds the demo data and demo photos (same every run) |

## What is in the demo

| Page                       | What you see                                                         |
| -------------------------- | -------------------------------------------------------------------- |
| `/` Welcome                | A short video, the guided tour, and buttons to pick a view           |
| `/commissioner`            | City overview: cleanliness, targets, zones, wards, attendance, plants |
| `/commissioner/zone/:id`   | One zone: ward map and ward table                                    |
| `/ward/:id`                | One ward: beats, places and latest reports                           |
| `/inspection/:id`          | One report: photos, map pin, AI opinion, SI decision, fix and timeline |
| `/ulb`                     | ULB officer's daily work: reports to review, fixes in progress, gaps |
| `/attendance`, `/plants`   | Worker attendance, and waste plant results                           |
| `/book`                    | Request a 20-minute demo (saved in the browser, sent by WhatsApp)    |

The site works on a 390px-wide phone and on a large screen. Every page has English and Hindi (button in the header) and a "Demo data" badge.

## How the real product works (short version)

City → Zones → Wards → Beats → registered places (bins, toilets, roads, drains).

1. A **Daroga** (field inspector) visits places and takes photos with the time and location.
2. **AI** gives a first opinion: clean or not cleaned. It never changes the official result.
3. A **Sanitary Inspector (SI)** records the official result: Cleaned or Not cleaned.
4. A **ULB officer** sends not-cleaned places for action. An **IEC officer** gets them fixed and uploads a new photo.
5. The **Commissioner** sees the whole city.


## Built with

Vite, React, TypeScript, Tailwind CSS, React Router, Recharts, react-i18next, lucide-react.
Maps are drawn SVG grids, not real map tiles.

Powered by Apricity Digital.
