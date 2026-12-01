# swlportfolio.com

Personal portfolio for Snorre — Technical Artist & real-time 3D developer.

Plain HTML, CSS and vanilla JavaScript. **No framework and no build step** — GitHub Pages
serves these files exactly as they are.

---

## Contents

```
index.html                  Home: hero and the project list
bio.html                    Bio: who you are, the gravity switch, contact
music.html                  Music: every song with its SoundCloud player
comedy.html                 Comedy: every video, playable on the page
404.html                    Served by GitHub Pages for any unknown path
tools/content-check.mjs     `node tools/content-check.mjs` — what is still TODO
projects/
  _template.html            Copy this to add a new project page
  <slug>.html               One thin stub per project (all content comes from data)
assets/
  css/site.css              The only stylesheet
  js/projects.js            ← ALL project data. This is the file you edit.
  js/site.js                Builds nav, project list, project pages, embeds, lightbox
  js/cubois-escape.js       Cuboi's Escape, the playable project (loaded only on its page)
  js/configurator.js        The 3D configurator (an ES module, imported only when opened)
  js/gravity.js             The bio page's gravity switch (loaded only by bio.html)
  fonts/                    Self-hosted variable fonts (see Typography below)
  img/projects/<slug>/      Per-project media
  img/placeholder/          Generic placeholders
  models/                   .glb files for the 3D viewer
  audio/                    Self-hosted music (if not using SoundCloud)
demos/<slug>/               Three.js demos, loaded in an iframe on click
CNAME                       Custom domain for GitHub Pages
.nojekyll                   Stops GitHub Pages running Jekyll over the files
favicon.svg                 Tab icon
sitemap.xml, robots.txt     Basic SEO
```

---

## Theme

Three themes, one switch: the three buttons at the right of the top bar are **Light**,
**Dark** and **Disco**. Light is the default; the choice is remembered in
`localStorage["swl-theme"]`.

Both plain palettes are tokens at the top of `site.css`: the base `:root` block is the dark
set and section 33 re-declares every token for light. Nothing outside those blocks names a
colour, so a new component themes itself.

**Disco** (section 34) is the dark set with the lights on. The accent is a hue that travels
round the colour wheel every seven seconds (a registered `@property`, so it animates), and
everything drawn in the accent goes with it: links, the current nav item, chips, the game's
sling. Behind the page three coloured spotlights sweep and mirror-ball glints drift past, and
the wordmark letters flash in turn. Under reduced motion it is a still disco: the colours
stay, nothing moves.

A tiny inline script in each page's `<head>` sets `data-theme` before first paint, so there
is no flash of the wrong theme. Anything that paints its own colours listens for the
`swl-theme` event on `document` and re-reads the tokens — the game and the configurator do.

The placeholder SVGs are drawn for a light page; under Dark and Disco the stylesheet inverts
them (keeping their hue, so the blue labels stay blue). Real photographs are not SVGs, so
they are never touched; the one SVG that is real art (the Cuboi thumbnail) is excluded by
name in that rule.

**Moving between pages.** Every page is a thin HTML shell that `site.js` fills in, so three
things keep navigation still: each page's `<head>` holds the first paint until the scripts
have run (`<link rel="expect" href="#built" blocking="render">`, with an empty `#built` after
the scripts — keep both if you add a page); all three fonts, including the wordmark's Tektur,
are preloaded; and `scrollbar-gutter: stable` keeps room for the scrollbar so a page does not
shift sideways when it appears. On top of that, same-site navigations cross-fade (a
cross-document view transition) with the header held still. Browsers without these features
fall back to an ordinary page load.

**Performance.** A few rules keep the site cheap to run:
- Below-the-fold content (home-page entries, a project's gallery and pager, the footer) uses
  `content-visibility: auto`, so the browser skips laying it out and painting it until it is
  near the screen. Each has a stand-in height computed from the column width (and, for a
  gallery, its image count, which `site.js` passes as `--gal-n`), accurate to a few percent,
  so the scrollbar does not jump. If you change the entry or gallery layout, re-check those
  numbers in section "Rendering what is on screen" of `site.css`.
- Disco's hue moves in 12 steps a second rather than on every frame (each step restyles the
  whole page), and its spotlights and glints move only by `transform`, which the GPU handles
  without repainting.
- The 3D configurator starts downloading Three.js as soon as a pointer or keyboard reaches
  its button, so the click opens it without a cold download.
- The music page opens its connection to SoundCloud while it loads.

**Print.** Section 36 is a print stylesheet: navigation, player, game and posters drop out,
fills become hairlines, and external links print their URL. A project page prints as a
one-page fact sheet.

## Typography

Three self-hosted variable fonts, no third-party requests:

| Face | Role | Axes |
| --- | --- | --- |
| **Schibsted Grotesk** | Display and UI | weight 400–900 |
| **JetBrains Mono** | Data only — values, indices, counters | weight 400–600 |
| **Tektur** | The wordmark only ("Snorre WL") | weight 400–900, width 75–100% |

All three are SIL Open Font License; the licences ship in `assets/fonts/`.

Each family is two `.woff2` files (latin and latin-ext) split by `unicode-range`, so
a visitor typing English only ever downloads the latin subset. Initial font cost is
about 97 KB.

The mono/display split is a rule, not a texture: **monospace is reserved for data** —
spec values, index numerals, image counters, TODO chips. Labels, navigation, buttons
and prose all use Schibsted Grotesk. If you add UI, keep that split; mono used as
general "technical" decoration is what makes a page look costumed rather than engineered.

Schibsted Grotesk is an editorial grotesk drawn in Oslo (it is Schibsted's house face,
released under the OFL). The display voice is carried by weight: `--weight-display: 700`
in `site.css` sets every heading and project title at once. `--width-display` is kept as
a hook at `100%` for any future face that has a width axis.

### The wordmark

The name in the header is a small toy: click a letter and it pops and moves to the next
of five colours; its neighbours ripple. Colours are remembered in `localStorage`. The
letters are presentational — the accessible name is a hidden copy of the text — and the
whole thing respects `prefers-reduced-motion`. The wordmark is not a link (so the toy never reloads the page); Home and Bio sit beside it.

### Measure

`--measure: 52ch` is calibrated against **measured output**, not assumed: 52ch of
Schibsted Grotesk renders at about 70 characters per line, inside the 65–75 band that
reads comfortably. If you swap the display face, re-measure rather than reusing 52 —
the `ch` unit is the width of the font's `0`, which varies a lot between faces.

---

## Adding or editing a project

Everything on the site is generated from the `window.PROJECTS` array in
[`assets/js/projects.js`](assets/js/projects.js). To add a project:

1. **Add the data.** Copy an existing object in `projects.js`, change the fields, and give
   it a unique `slug` (lowercase, hyphens).
2. **Add the page.** Copy `projects/_template.html` to `projects/<slug>.html` and change
   the lines marked `EDIT` — the `<title>`, the meta description, the canonical/OG URLs,
   and `data-slug` on the `<body>` tag. `data-slug` **must** match the slug in the data.
3. **Add the media.** Drop images into `assets/img/projects/<slug>/`.

The header menus, the home page list, the datasheet, the breakdown, the gallery and the
prev/next pager all update automatically. Nothing else needs editing.

To reorder projects, reorder the objects in the array. To hide one, comment it out.

### Categories

Categories are the site's main navigation: the header carries every category as a column
with all of its projects listed, nothing behind a hover. The category name links to its
group on the home page; the current project is marked. The list of categories — and
their order — is `window.CATEGORIES` near the top of `projects.js`; each project names its
group with a `category` field. The home page ledger, the prev/next pager on project pages
and the `[` / `]` shortcuts follow the same order.

A category with no projects appears with a TODO marker in draft mode so the structure is
visible while you fill it in (visitors never see it); remove it from `CATEGORIES` to drop
it. A project whose category is not in the list is appended at the end under "Other".

### TODO markers and draft mode

Any string value in `projects.js` that begins with `TODO` is an unfinished field. What a
viewer sees depends on **draft mode**:

| | Draft mode on (you) | Draft mode off (visitors) |
| --- | --- | --- |
| A `TODO` value | Blue chip with the note | A quiet "—", or the item is dropped from its list |
| Empty category | Shown with a marker | Hidden |
| Section with a `TODO` source (video, demo, 3D) | Inert poster with the note | Section absent |
| Breakdown block that is all `TODO` | Shown | Absent |
| Link whose URL contains `TODO` | Shown with a chip | Hidden |
| Music player with no real source | Shown with the note | Absent |
| The contact block | Shown | Absent until at least one real link exists |

Turn draft mode on by opening any page with `?draft=1` — it is remembered in that browser;
open `?draft=0` to see the site as a visitor. Nothing is deleted either way; draft mode only changes what renders.

Search the repo for `TODO` to find everything still outstanding.

Visitors never see the word TODO anywhere: fields that are still TODO are left out (taglines, summaries, notes, captions, datasheet rows, before/after pairs whose images are TODO, placeholder gallery images — an `.svg` whose alt is still TODO — and a turntable whose frames are still the `.svg` placeholders), alt text that is still TODO is emptied rather than read aloud, and a code sample whose file name or first line is a TODO comment stays draft-only.

### Optional sections

* Set `demo: null` to hide the Live Demo section for a project.
* Set `video: null` to hide the Video section.

### Optional extras

Any project can also carry these; leave them out and the section simply does not render.

| Field | What it renders |
| --- | --- |
| `metrics: [{ label, value }]` | A row of figures in the datasheet — frame time, tri count, draw calls, resolution. The numbers a technical artist is judged on. |
| `short: "…"` on a project | A shorter name for the header menu, for long titles. |
| `links: [{ label, url }]` on a project | A "Links" row in the datasheet: a shop, a team site, a store page. |
| `top: true` in a project's `demo` | Puts the live demo at the top of the page in place of the hero image (the hero is still used for the thumbnail). |
| `top: true` in a project's `video` | Puts the video straight under the hero image instead of near the end of the page. |
| `{ video, poster, alt }` as a gallery item | A short looping clip in place of a GIF: muted, plays only while on screen, stays on its poster under reduced motion. Keep clips small (a few MB, H.264 MP4 in `assets/video/`). |
| `fit: "contain"` on a gallery image | Shows the whole image letterboxed on a dark frame instead of cropping it to 16:10. For screenshots of Blueprint graphs, settings panels and code. |
| `compare: [{ before, after, beforeLabel, afterLabel, caption }]` | Before/after image sliders. Draggable, keyboard-operable (arrow keys), announced as a slider. Ideal for shader, material and post-processing work, or wireframe vs shaded. |
| `spin: { dir, count, ext, pad, alt, note, heading }` | A turntable: photographs of the object shot one step at a time, played back by dragging (also a slider and the arrow keys). Files are `<dir>/01.<ext>`…; `frames: [ ... ]` names them yourself. Shoot one full turn, 24–36 frames, same exposure and framing. Only the first frame loads until a visitor starts turning it. Built for the Snøstjerne lamps; works for any object. |
| `configurator: { ready, heading, note, model, options }` | A real-time 3D configurator in the style of a car configurator: the options are radios beside the stage (pills, or swatches for colours), and every choice is applied live — colours tween, materials swap, mount and size rebuild the geometry. Above the stage: time of day (Day / Evening / Night — at night the bulb lights the shade and the floor in the chosen colour temperature), camera positions (Hero / Front / Top / Detail), an auto-turn, and a PNG snapshot. "Copy link" puts the configuration in the URL (`#cfg=mount:table,colour:red,…`); opening that link opens the page configured. Three.js loads from jsDelivr only when the visitor opens it (`assets/js/configurator.js`). With no `model.src` a procedural star lamp stands in; give it a `.glb` and a `parts` map (slot name → mesh names, `Shade*` matches a prefix) and the same options drive the real model. `ready: false` keeps the section in draft mode. The Snøstjerne page has one with placeholder options. |
| `model: { src, poster, environment, note }` | An interactive 3D viewer for a `.glb`/`.gltf` (orbit, zoom, auto-rotate). Files go in `assets/models/`. The viewer library and the model are only fetched after the visitor clicks. |
| A breakdown entry as `{ code, lang, file, caption }` | A code block with light syntax colouring (comments, strings, numbers, keywords for HLSL/GLSL/C++/JS). Use it to show the actual shader or Blueprint-adjacent C++. |

The F-16 project carries a `TODO` example of each so you can see the shape.

### Cuboi's Escape, the playable project

Under the "Mini web games" category is Cuboi's Escape (`assets/js/cubois-escape.js`, no library): a
project whose page opens with the game itself in place of a hero image (`game: "cubois-escape"`
in `projects.js` does that; the script is only loaded on that page, and the home page links to
it under the headline). It is drawn the
way Blender's viewport draws things: a perspective camera, solid grey shading, the orange
outline on the selected object, a grid floor with the red and green axes. A cube sits at rest
on a pad in a boxed-in level with terrain blocks and coins (each coin has a dashed pin and a
shadow on whatever is under it, so its height reads at a glance). Pull back anywhere on the
canvas, slingshot style (the band and the predicted arc are drawn while you hold), and
release to launch it; it flies, tumbles, lands and bounces, and collects any coin it passes
near (the pick-up radius is generous; a burst of glitter and a "+1" mark the catch). The
walls are springy (restitution 0.82 against 0.3 for everything else), so bank shots work. The
Space key or the Jump button hops the cube straight up from rest; while airborne you get one
extra jump (tap, Space or the button) and one extra sling (pull and release) per flight.
Coins caught within a second of each other chain into a combo that pays a growing bonus
(+1, then +2...). Each level also has one cyan gem, placed high and far from the pad with a
tighter pick-up radius; it is worth five coins and is not needed to clear the level. Sling again
from wherever it stops. Clear every coin and the next level is generated (more and taller
blocks, more floating coins as the number climbs); level 1 is hand-placed. The camera orbits
with a right- or middle-button drag, the arrow keys (canvas focused) or the four buttons under
the canvas; Reset (or R with the canvas focused) puts the cube back on the pad.

There are ten levels; the readout shows "n / 10". Clearing the tenth ends the run with a
finale: a night sky with fireworks and Cuboi dancing on the grid, and a tap starts a new run
from level one with the wallet and purchases kept.

Coins are money. The shop under the canvas sells colours (13), finishes (glossy, metallic,
wireframe, neon, rainbow), outline colours, faces (the cube wears a tiny face on one side: it
blinks at rest, its eyes widen with speed and its mouth opens on a fast flight) and extras: a
trail, sparkles in flight, a party hat, spring boots (higher jumps) and a second air sling. An
item is bought once and equipped with a click. Wallet, purchases, equipped look and level
number persist in `localStorage["swl-cube"]`. Prices are the `COLOURS`, `FINISHES`,
`OUTLINES`, `FACES` and `EXTRAS` tables at the top of the shop section.

Nothing is scripted: gravity, semi-implicit Euler at 240 Hz, a quaternion orientation, and
impulse-based contacts with restitution and Coulomb friction, generated from the cube's
corners against every box and each box's corners against the cube. The readout is real: the
page's own frame rate, level, coins collected, shots taken, and the cube's speed. It pauses
when scrolled out of view or when the tab is hidden, caps at 2x pixel density, and renders a
single static frame when the visitor's system has reduced motion on. Colours are read from
the CSS tokens.

### The music page

`music.html` lists every song in `window.SONGS` (in `projects.js`), each as a card with
SoundCloud's own player as a wide banner — artwork, waveform, play button — and a link to the track. Adding a
song is adding its SoundCloud link:

```js
window.SONGS = [
  { url: "https://soundcloud.com/snowray/new-track", title: "New Track", artist: "Snowray", year: "2026" },
  { url: "https://soundcloud.com/snowray/backup-the-dance", title: "Runner", artist: "Snowray" }
];
```

Only `url` is required (the title defaults to the link's name). The **Music** column in the
header lists the songs and links to the page, and each song has its own anchor
(`music.html#song-backup-the-dance`). The players load as they come near the screen, and they
take turns: starting one pauses any other, including the bar player under the header, and the
bar player pauses them. The bar player under the header is currently off
(`window.SOUNDCLOUD = null`); set it to a track or playlist to bring it back.

### The comedy page

`comedy.html` lists every entry in `window.COMEDY` (in `projects.js`). Paste a link and it
appears on the page and in the **Comedy** column in the header:

```js
window.COMEDY = [
  { url: "https://www.youtube.com/watch?v=VIDEO_ID", title: "Sketch title", year: "2026" },
  { url: "https://www.youtube.com/shorts/VIDEO_ID",  title: "A Short" },
  { url: "https://www.tiktok.com/@you/video/123",    title: "On TikTok" }
];
```

YouTube videos and Shorts play on the page through the same click-to-load player as the
project videos (privacy-enhanced mode; nothing loads from YouTube until someone presses play,
apart from the thumbnail). Shorts get a tall 9:16 frame. Any other link — TikTok, Instagram,
X, Vimeo — becomes a card that opens it. Starting one video puts any other back to its
poster. Until there is at least one entry, visitors see "New videos soon." and the Comedy
link stays out of the header; in draft mode you see where to add them.

### The bio page

`bio.html` has the name, the role line, the About text and the contact block. The text is
plain HTML: edit the paragraphs directly. The **Bio** link in the header goes here.

Next to the text is a **gravity switch**. Press it and every word marked `data-gravity` (the
name, the role line and each About paragraph) turns into a rigid box and falls: it tumbles,
lands on the bottom of the screen and on the words already down there, and can be picked up
and thrown. "Put it back" (or Esc) flies every word to its place and restores the text. The
solver is a small Box2D-Lite-style one in `assets/js/gravity.js` (oriented boxes, clipped
contact pairs, sequential impulses with friction and warm starting); 150 words settle in
about 7 ms a frame. The real text never leaves the page — it goes transparent, so screen
readers and find-in-page still work — and the switch is hidden under reduced motion. Add
`data-gravity` to any element on the page to let its words fall too.

### Contact

`SITE.contactLine`, `SITE.availability` and `SITE.links` in `projects.js` feed the closing
block on the home page, the footer, and the contact links at the right of the header
(`SITE.primaryLinks` chooses which labels appear there; they drop to the footer on phones). `availability` is optional; leave it
as `TODO` and visitors will not see it.

### Keyboard and navigation

* **Ctrl K** (⌘K on Mac) opens a quick switcher listing every project. Type to filter, arrows to move, Enter to open.
* On a project page, **`[`** and **`]`** step to the previous / next project.
* Neither fires while you are typing in a field.

---

### Checking what is left

```
node tools/content-check.mjs
```

Reads `projects.js` and prints, per project, every field still marked TODO and every
placeholder image not yet replaced, then anything structurally wrong: a project with no
page, a page with no project, a `data-slug` that does not match, a missing sitemap entry, a
`spin.count` that disagrees with the folder. It exits 1 on a structural problem and 0
otherwise — TODOs alone do not fail it, because draft mode keeps them away from visitors.

### Structured data

`site.js` appends one JSON-LD block per page, built from the same `projects.js`: a `Person`
on every page, plus a `CreativeWork` (or `Product`, for a physical product) and a breadcrumb
on a project page. TODO values and placeholder URLs are left out rather than published, so
nothing goes to Google that is not true yet.

## Media

Placeholder art is currently `.svg` files that say **TODO — ADD MEDIA**. Replace them with
real images and update the paths in `projects.js`.

Suggested sizes:

| Purpose | Size | Notes |
| --- | --- | --- |
| Hero | 1920 × 1080 | 16:9, the largest image on the page |
| Thumbnail | 1200 × 750 | Home page project list |
| Gallery | 1600 × 1000 | Displayed at 16:10, opens full size in the lightbox |
| Demo / video poster | 1600 × 900 | Shown until the visitor clicks |
| Social share (`og:image`) | 1200 × 630 | **Must be JPG or PNG** — most platforms will not render an SVG |
| 3D model | — | `.glb` preferred, under ~10 MB, Draco or meshopt compressed |

Use JPEG or WebP for photographic renders. Keep heroes under roughly 400 KB.

### Hero video

To use a looping video hero instead of a still, set the project's `hero` to:

```js
hero: {
  type: "video",
  src: "assets/video/<slug>-hero.mp4",
  poster: "assets/img/projects/<slug>/hero.jpg",
  alt: ""
}
```

It plays muted, inline and looped. Keep it short and small — under about 5 MB — since it
loads with the page. GitHub Pages has a soft limit of 1 GB per repository and files must be
under 100 MB each. For anything longer, use a YouTube embed instead.

### YouTube

Set `video.youtubeId` to just the ID, not the whole URL. For
`https://www.youtube.com/watch?v=AbC123xyz` the ID is `AbC123xyz`.

Nothing is requested from YouTube until the visitor clicks play, and the embed uses
`youtube-nocookie.com`.

### Live demos

Put a self-contained demo in `demos/<slug>/` with its own `index.html` and relative asset
paths, then point `demo.url` at it. The iframe is only created on click, so WebGL never
affects the load time of the project page. `demo.url` can also be an external URL.

---

## Music player

A slim player bar sits under the header on every page (title and artwork,
transport, seek bar and times). It only exists when a music source is configured. It has
two possible sources, configured at the bottom of
[`assets/js/projects.js`](assets/js/projects.js).

### SoundCloud (recommended)

```js
window.SOUNDCLOUD = {
  url:    "https://soundcloud.com/<user>/sets/<playlist>",   // a track or a playlist
  title:  "Selected tracks",   // shown before the first play
  artist: "BY SNORRE",
  count:  8                    // optional: track count, shown as "01 / 08" before load
};
```

The site keeps its own controls and drives a **hidden SoundCloud widget** underneath via
the SoundCloud Widget API — so you get real track titles, artist names and artwork
without the stock orange embed. Prev/next move through a playlist; seek, keyboard nudge
and the progress bar all work.

**Nothing from SoundCloud is requested until the visitor presses play** — no script, no
iframe, no cookies. On first play the button breathes while the widget is created (a
second or so), then playback starts. A small "Streams via SoundCloud" credit links to
the source.

Tracks must be public on SoundCloud. Private tracks and tracks the owner has blocked
from embedding will show a TODO-style error in the player rather than failing silently.

### Self-hosted files

Leave `SOUNDCLOUD.url` as `"TODO"` (or delete `window.SOUNDCLOUD`) and list files in
`window.TRACKS` instead:

```js
{ title: "Track name", artist: "BY SNORRE", src: "assets/audio/track.mp3" }
```

Drop the files into `assets/audio/`. MP3 plays everywhere; `.m4a` and `.ogg` are fine in
modern browsers. A 320 kbps MP3 is roughly 2.4 MB per minute and GitHub Pages serves it
without a CDN, so keep an eye on file sizes. Nothing downloads until play is pressed.

### Behaviour shared by both sources

* Track, position and play state are kept in `sessionStorage`, so moving between pages
  resumes where the visitor left off. Browsers may refuse to resume audio without a
  click on a fresh page; if so the player shows paused at the right position and one
  press continues.
* A `TODO` source is skipped. If nothing real is configured the player shows a note
  instead of controls, so the site never ships a dead play button.
* Remove the player entirely with `window.SOUNDCLOUD = null; window.TRACKS = [];`.

---

## Running it locally

Because there is no build step, you can open `index.html` directly in a browser. A local
server is closer to how GitHub Pages will serve it:

```bash
python -m http.server 4321
```

Then open <http://localhost:4321>.

---

## Deploying to GitHub Pages

### 1. Create the repository and push

```bash
git init
git add .
git commit -m "Initial portfolio site"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

### 2. Turn on Pages

In the repository on GitHub: **Settings → Pages**.

* **Source:** `Deploy from a branch`
* **Branch:** `main`, folder `/ (root)`
* Save.

The first build takes a minute or two. The site then appears at
`https://<your-username>.github.io/<your-repo>/`.

> **Note on repository names.** If you name the repo `<your-username>.github.io`, the site
> is served from the domain root and all links work as-is. If you use any other name, the
> site is served from a subfolder, which breaks root-relative paths — but this site uses
> only *relative* paths, so it works either way.

### 3. Connect swlportfolio.com

The `CNAME` file in this repo already contains `swlportfolio.com`, which tells GitHub which
domain to expect. You also need DNS records at your domain registrar.

**For the apex domain** (`swlportfolio.com`), create four `A` records — all with host `@`:

```
185.199.108.153
185.199.109.153
185.199.110.153
185.199.111.153
```

If your registrar supports `ALIAS`/`ANAME` records, a single one pointing at
`<your-username>.github.io` is preferable to the four A records.

**For the www subdomain**, create one `CNAME` record:

```
Host: www    Value: <your-username>.github.io
```

Then in **Settings → Pages → Custom domain**, enter `swlportfolio.com` and save. GitHub
verifies the DNS, which can take anywhere from a few minutes to 24 hours.

Once the check passes, tick **Enforce HTTPS**. GitHub issues a Let's Encrypt certificate
automatically; the option stays greyed out until DNS has fully propagated.

### 4. Verify

```bash
# Should return the GitHub Pages IPs
nslookup swlportfolio.com
```

---

## Troubleshooting

**The site deploys but has no styling.** Check that `.nojekyll` exists in the repo root.
Without it, GitHub Pages runs Jekyll, which ignores files and folders beginning with an
underscore — including `projects/_template.html`.

**Project pages are blank.** The page body is generated by JavaScript. Open the browser
console and check that `data-slug` on the `<body>` tag exactly matches a `slug` in
`projects.js`. A mismatch shows a "Project not found" message.

**A custom domain stops working after a push.** Confirm `CNAME` is still in the repository
root. Setting the domain through the GitHub UI creates this file; deleting it removes the
domain.

**Images 404 on GitHub Pages but work locally.** Paths are case-sensitive on GitHub Pages
and usually are not on Windows. Check the exact capitalisation of filenames.

---

## Browser support

Modern evergreen browsers. Uses `IntersectionObserver` (with a graceful fallback),
CSS custom properties, `aspect-ratio` and CSS Grid. `prefers-reduced-motion` is respected.
