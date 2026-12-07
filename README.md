# selection-tint

A Claude Code mod for the Claude desktop app. It tints the app in one of eight colors, in light mode and dark mode, so the selected session row in the sidebar takes that color instead of plain gray.

**This is a whole-app theme, not only a row highlight.** The app has no separate color for the selected row, so the mod tints the backgrounds the row sits on. Read "What it changes" before you install.

## What it changes

The app paints the selected row as a translucent wash over the sidebar: 10% black in light mode, 15% near-white in dark mode. That wash color is also the body text color, so tinting it would color the text. Instead, the mod tints the backgrounds behind the wash. The row keeps the app's own wash and takes its hue from the background.

### Light mode

- The page, cards, and panels turn a pale version of your color.
- The selected sidebar row is a deeper shade of the same color.
- Text and solid buttons stay black.

### Dark mode

- The page, cards, panels, and menus turn the color's dark partner: a deep jewel tone, such as raspberry for `pink` or amber for `yellow`. The table under "Colors" lists each pair.
- The selected sidebar row is a lighter shade of the same jewel tone.
- Text is near-white with a slight cast of the jewel tone. Solid buttons stay near-white.
- Borders and toggle switches keep the app's own strength.

In light mode, all eight colors carry the same color strength, so none looks grayer than the others, and each hue matches a reference color for its name. Pastel colors such as yellow, pink and lavender do not exist as dark colors: made dark, yellow turns brown and pink turns plum. So dark mode uses a jewel-tone partner for each color, as saturated as the screen can show at that depth.

The terminal and editor extensions do not draw themes, so the mod has no effect there.

## Install

At the prompt of a terminal session:

```
/plugin install selection-tint --marketplace csimonson62/selection-tint
```

Answer `y` to add the marketplace, choose a scope, then choose a tint color and mode. You can change both later with `/tint`.

From a shell:

```
claude plugin install selection-tint --marketplace csimonson62/selection-tint
```

In the desktop app, where `/plugin` does not run: click **+** next to the prompt box, then **Plugins**. Add the marketplace `csimonson62/selection-tint`, then add the plugin. Then type `/tint` to pick a color and mode.

## Colors

See all eight in light and dark mode: [Selection Tint Swatches](https://claude.ai/artifact/PSfHxuYbyrJr1vQVC75jUn).

| Name | Light mode page | Dark partner | Dark mode page |
| --- | --- | --- | --- |
| `cyan` (default) | `#a7f0fe` | petrol | `#032c31` |
| `teal` | `#aff9ec` | jade | `#042e26` |
| `mint` | `#bdf8d7` | emerald | `#042f18` |
| `lime` | `#d8f2bd` | moss | `#212b03` |
| `yellow` | `#f7e8af` | amber | `#382002` |
| `pink` | `#ffc3dc` | raspberry | `#4b0422` |
| `lavender` | `#dbc9fe` | amethyst | `#360558` |
| `sky` | `#a3dfff` | sapphire | `#022453` |

Each color passes the desktop app's own contrast check, so the app paints it.

## Known limits

- Some small status colors (the warning fill, git status labels, green "success" text) have lower contrast on tinted backgrounds than on the app's stock ones. They still paint.
- The selected row's strength is fixed by the app: 10% in light mode, 15% in dark mode. A mod can change the color behind it, not the strength.
- The tint applies inside sessions only. App-level pages (Search, Artifacts, Plugins) keep the app's own colors, because a mod's theme is set per session.

## Change the color or mode

### In the desktop app or a terminal

Type `/tint` in the message box and press Enter. A small panel opens with two dropdowns:

- **Color:** one of the eight colors above.
- **Mode:** **System** follows the app's own light/dark setting. **Light** or **Dark** keeps the app in that mode.

A pick applies at once and is kept for new sessions. Press Esc to close the panel.

### In a terminal, with the config menu

Run `claude`, type `/config`, and set **Tint color** and **Mode**. The desktop app's message box does not open `/config`, so use `/tint` there.

### In the settings file

Open `~/.claude/settings.json` (on Windows, `C:\Users\<you>\.claude\settings.json`) and add:

```json
"pluginConfigs": {
  "selection-tint": { "options": { "color": "pink", "mode": "system" } }
}
```

`color` is one of the eight names above. `mode` is `system`, `light` or `dark`. The change takes effect in the next session.

### Add a color of your own

Add an entry to `TINTS` in `hooks/register.tsx` and its name to the `options` list in `.claude-plugin/plugin.json`. Each entry needs a `darkName` for its dark partner, three pale light-mode shades, four deep dark-mode shades, and three dark-mode text colors, all six-digit hex, darkest shade first. Check it with `checkColors` from `hooks/make-colors.js`: a line that starts `Desktop won't paint this theme` means the app ignores the whole theme.

`hooks/make-colors.js` and `hooks/make-colors.d.ts` are generated from the app's design system. Do not edit them.

## License

MIT
