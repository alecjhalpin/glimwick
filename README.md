# Glimwick

An original pocket role-playing game for the browser, made for iPhone and happy anywhere else.

You are an apprentice lamplighter on an island that fog is swallowing. Walk the roads, catch Glims (small creatures born when lamplight falls on ordinary things), relight four beacons, and climb the Long Stair to the Great Lamp.

## Play

There is no build step and nothing to install. Serve the folder with any static web server and open it:

    python3 -m http.server 8000

Then visit http://localhost:8000.

To host it on GitHub Pages, open the repository's Settings, then Pages, choose "Deploy from a branch", and pick `main` and `/ (root)`.

## On iPhone

Open the hosted page in Safari, tap Share, then Add to Home Screen. It opens full screen, and works offline after the first visit. Sound follows the silent switch.

## Controls

| | Touch | Keyboard | Gamepad |
|---|---|---|---|
| Walk | Cross pad | Arrows or WASD | D-pad or left stick |
| Talk, choose | A, or tap the screen | Z, Space or Enter | A |
| Back, run | B | X, Backspace or Shift | B |
| Menu | Menu | Esc or M | Start |

## Saving

The game saves in the browser when you change places, and from the menu. Help has a save code for moving to another device.

## Files

- `js/engine.js`: 160x144 framebuffer, palettes, font, sprite sculptor, input, dialogue
- `js/art_glims.js`, `js/art_world.js`: creatures, tiles, buildings and people, all drawn in code
- `js/data.js`: types, moves, Glims and items
- `js/maps.js`: every map, with its people, trainers and wild Glims
- `js/battle.js`, `js/ui.js`, `js/audio.js`: battles, menus, and music
- `js/main.js`: walking, story, saving and the frame loop
- `js/shell.js`: screen sizing, touch, keyboard and gamepad
- `sw.js`: offline cache. Raise the number in `CACHE` when you ship a change.
