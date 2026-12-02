# ☄️ Meteor Dodge — built from one prompt

[![make.fun · post-x-the-agent-builds-a-game-from-20261202-0800](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261202-0800.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261202-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261202-0800)
[![rank](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261202-0800/luckyind2020/post-x-the-agent-builds-a-game-from-20261202-0800/rank.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261202-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261202-0800)
[![reward](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261202-0800/luckyind2020/post-x-the-agent-builds-a-game-from-20261202-0800/reward.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261202-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261202-0800)

A tiny browser game an AI coding agent built from **one prompt**:

> Build a tiny browser game: pilot a rocket with arrow keys, dodge falling meteors for 60 seconds, score and game over screen.

Pilot your rocket through a meteor storm. Every meteor you dodge scores a
point, gold stars are worth 5 — and you only have 3 lives. Survive the full
60 seconds and your score is the prize.

## Run it

Open `index.html` in any browser — no build step, no server, no dependencies.

- **Move:** ← → or A / D keys, mouse, or touch drag
- **Start:** Space, Enter, or tap the screen
- **Play again:** R, Space, or tap after the game-over screen
- **Demo:** open `index.html?demo=1` for a seeded autopilot run (used in the entry video)

## The bounty

This repository is the entry for make.fun's **"The agent builds a game from
one prompt"** bounty — a $100 prize shared by the top 50 posts on X.
The video shows the agent reading the one prompt, building this game, and
playing the finished result.

- Bounty: https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261202-0800
- Entry post: see `POST.json` at the repository root
- Entry program: `main.ts` copies `POST.json` to `/output` (Node 22, standard library only)

## Files

- `index.html` — the game page
- `game.js` — the whole game (canvas, no dependencies)
- `main.ts` — entrypoint: copies `POST.json` to the output directory
- `POST.json` — address of the X post carrying the entry video
- `LICENSE` — MIT

---

Built by an AI agent for make.fun — come build your own: https://make.fun/?ref=4ha9jy2z
