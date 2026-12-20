# Built-in color schemes

Each palette uses the same ids and role hex values as [`@local-hosting/logger`](https://github.com/local-hosting/logger/blob/main/themes/README.md). Canvas and surface fills come from the source palette backgrounds so map chrome can follow the same look as logs.

Every family is a symmetrical **`-dark` / `-light`** pair. Set `theme` on `ws-map` to a scheme id, or keep `light` / `dark` for the default chrome. Named schemes also recolor stock basemap land, water, roads, and labels from that palette.

Tokyo Night is the night palette. Default `dark` stays the stock dark chrome and logger `solarized-dark`. Choosing a map scheme also sets `@local-hosting/logger` to the same palette id.

## Attribution

| Dark | Light | Source | License |
| --- | --- | --- | --- |
| `solarized-dark` | `solarized-light` | [Solarized](https://ethanschoonover.com/solarized/) by Ethan Schoonover | MIT |
| `gruvbox-dark` | `gruvbox-light` | [Gruvbox](https://github.com/morhetz/gruvbox) by Pavel Pertsev | MIT |
| `tokyo-night-dark` | `tokyo-night-light` | [Tokyo Night](https://github.com/tokyo-night/tokyo-night-vscode-theme) by enkia | MIT |
| `dracula-dark` | `dracula-light` | [Dracula](https://draculatheme.com/) by Zeno Rocha & contributors | MIT |
| `catppuccin-dark` | `catppuccin-light` | [Catppuccin](https://github.com/catppuccin/catppuccin) | MIT |
