# The Forgotten: Relics of the Lost

A hidden traitor card game for 5 to 8 players. Play against bots, or online with friends using a join code.

## Run locally

    npm install
    npm run dev

Then open http://localhost:8787

## Deploy

Runs on Cloudflare Workers. The page is in `public/`, and `src/worker.js` relays the join code rooms.
Connect this repo in the Cloudflare dashboard (Workers & Pages, Create, Import a repository) and every push deploys.
