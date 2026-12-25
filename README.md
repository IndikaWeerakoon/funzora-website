# Funzora

Funzora is an indoor playground in Kadawatha, Sri Lanka. This website lets families
explore the playground with Kavi and Zora the tiger cub, browse Learn & Grow
activities, compare birthday party options, and plan a visit.

## Run locally

From the repository root, start a local web server with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in a browser. Use HTTP so
the browser can load the JavaScript modules. Press `Ctrl+C` to stop the server.

The site uses plain HTML, CSS, and JavaScript. Three.js is bundled in `vendor/`,
so you can preview the site without installing packages or running a build.

## Deploy to Cloudflare

The **Deploy Funzora** GitHub Actions workflow publishes the site to the
`funzora` Cloudflare Worker on each push to `main`. You can also run it
manually from the repository’s **Actions** tab by selecting the `main` branch.

Before the first run, open **Settings → Secrets and variables → Actions** in
the GitHub repository and add these repository secrets.

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account ID that hosts Funzora |
| `CLOUDFLARE_API_TOKEN` | An API token created with the **Edit Cloudflare Workers** template and scoped to that account |

Open the **Deploy to Cloudflare Workers** step in the Actions run to find
the deployed URL. [Cloudflare’s GitHub Actions guide](https://developers.cloudflare.com/workers/ci-cd/external-cicd/github-actions/)

## Where to make changes

| Files | What they control |
| --- | --- |
| `index.html` | Page content, navigation, party packages, visit details, and enquiry form |
| `wonderland.css`, `wonderland.js` | Shared styles, menus, dialogs, and WhatsApp enquiries |
| `adventure.css`, `adventure.js`, `world/` | Kavi and Zora’s interactive tour, characters, and scenery |
| `gallery.css`, `gallery.js`, `playthings.js` | Gallery and interactive 3D toys |
| `toybox.css`, `toybox.js`, `play/` | Toy drawer, puzzles, colouring activities, and running game |
| `party.css`, `party/` | Birthday party layouts and theme selection |
| `care/` | Supervised play section and mini-games |
| `assets/` | Logo, fonts, and shared images |

## Check an update

- Try **Start adventure** and **Browse site** on both mobile and desktop.
- Choose a party package and check that the enquiry form reflects your selection.
- Check the address, opening hours, and contact links in **Visit us**.

**Continue to WhatsApp** opens a prefilled message for the visitor to review
and send. The site does not store enquiries or confirm bookings. If the contact
number changes, update the `wa.me` link in `wonderland.js` and the contact
details in `index.html` together.
