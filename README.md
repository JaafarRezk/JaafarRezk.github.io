# Jaafar Rezk portfolio: Special Delivery

A 3D portfolio, live at https://jaafarrezk.github.io/. Visitors are "the request": they drive a yellow van through systems Jaafar has built. Each delivery earns an illustrated stamp, and the seventh earns a postcard of the route. `#read` opens the same content as a page.

    npm install
    npm run dev       # local
    npm run build     # static site in dist/, ready for any host

- `src/content.js`: every word on the site. Start here to update a job or project.
- `src/palette.js`: the colours of the city, stamps and postcard (`src/style.css` repeats them for the page).
- `src/stamps.js`: one drawn stamp per stop. `src/postcard.js`: the souvenir. `src/map.js`: roads, buildings and trees, shared by the city and the map.
- `src/world.js`: the city. `src/life.js`: pigeons, cat, painted route, ghost. `src/van.js`: driving feel. `src/game.js`: controls, light, camera and the rules of a run.
- `src/trip.js`: records a run, so the best one can be raced as a ghost. It is kept in the visitor's own browser.
- `src/render.js`: the panels and the reading page. `scripts/letters.mjs`: redo this if the display font changes.
- `public/`: the CV PDF offered for download.
