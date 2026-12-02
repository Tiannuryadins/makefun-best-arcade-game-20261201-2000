# VOIDBREAKER: Chain kills into a ×50 combo, charge OVERDRIVE, detonate the screen — 6 enemy AIs, 7 power-ups, boss every 5 waves, asteroid VOID STORMS, 3 lives

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Tiannuryadins/makefun-best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Tiannuryadins/makefun-best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original neon arcade shooter for the [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty on make.fun.

## The game

You are the last pilot in a void that eats ships. Enemies pour in from the dark — and every kill feeds two things at once: your **combo chain** and your **OVERDRIVE meter**. Keep the chain alive and the meter fills; break it with a single hit and both collapse. Fill the meter, press **X**, and the whole screen detonates.

## The systems (all visible in the screenshots)

- **Combo chain ×50** — every kill without taking a hit raises the chain; the multiplier is 1 + chain, capped at ×50. A 3-second timer bar is the game's heartbeat: hide and the chain dies, push and it pays. A hit resets the chain to zero.
- **OVERDRIVE meter** — kills charge it (faster while the combo is hot). At 100%, press **X** for a screen-clearing nova: every enemy takes 200 damage, all enemy bullets vanish, and you are invulnerable for 3 seconds.
- **6 enemy AIs, each a different decision** — DRIFTER (slow hexagon), WEAVER (sine-wave dodger), SPLITTER (bursts into 3 minis on death), SNIPER (parks, aims, fires at you), BOMBER (locks on and dives at your ship, explodes on contact), SHIELDER (6 HP armored tank with an HP bar).
- **7 power-ups** — SPREAD SHOT, RAPID FIRE, SHIELD (absorbs one hit), MAGNET (pulls drops to you), NOVA BOMB (free screen clear), OVERDRIVE +50, and EXTRA LIFE — the rarest drop in the game.
- **Boss every 5 waves** — THE WARDEN (wave 5) and TWIN MAW (wave 10) rotate 3 attack patterns: sweeping laser fan, spiral barrage, and minion calls, with a boss HP bar across the top of the screen.
- **VOID STORM waves** — asteroid fields drift through the arena; asteroids are destructible for points and lethal on contact.
- **Escalating waves** — 10 rotating wave families (FIRST CONTACT, SNIPER ALLEY, SWARM TIDE, SHIELD WALL, DIVE BOMBERS…), faster spawns and tougher shields as waves climb; at wave 6+ enemies that slip past can loop back from the top.
- **A game you can win or lose** — 3 lives, wave-clear bonuses scaled by your combo, a best-combo tracker, accuracy stats, and a persistent best score on the machine. Lose all 3 lives and the void takes your ship, with the cause in the feed.

## Controls

**WASD / arrows** move · **mouse drag** also steers · **fire is automatic** (an arcade game should always be shooting) · **X** OVERDRIVE when the meter is full · **P** pause · **R** restart after game over · **Enter / click** launch from the title screen.

## Play

Static files only — no network, no libraries, no audio. Serve `game/` (e.g. `node serve.ts`) and open `http://localhost:8080`, or open `game/index.html` directly in a desktop browser.

Deterministic where it matters: waves, drops and storms all grow from one seed (`?seed=N`). Staged screenshots use `?shot=title|combat|boss|overdrive`.
