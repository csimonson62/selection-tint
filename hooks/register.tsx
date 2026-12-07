import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

type Hex = `#${string}`

type Tint = {
  // Light mode: page, card and panel colors, darkest first.
  light: readonly [Hex, Hex, Hex]
  // Dark mode: page, card, panel and menu colors, darkest first.
  dark: readonly [Hex, Hex, Hex, Hex]
  // Dark mode text: primary, secondary, muted. A slight cast of the hue.
  darkText: readonly [Hex, Hex, Hex]
}

// How the app paints the selected sidebar row: a translucent wash of one
// gray over the sidebar (10% black in light mode, 15% near-white in dark
// mode). That gray is also the body text color, so tinting it colors the
// text. This mod tints the surfaces behind the wash instead. The row keeps
// the app's own wash, takes its hue from the page, and text stays neutral.
//
// Built in OKLCH. Each hue matches a reference color for its name (cyan
// #00bcd4, teal #14b8a6, mint #3eb489, lime #a3e635, yellow #facc15, pink
// #ff69b4, lavender #b57edc, sky #87ceeb). Every color uses the same chroma
// for each surface, so all eight read equally strong. Light surfaces sit as
// light as the hue allows at that chroma. Dark yellow is turned toward gold,
// because true yellow turns olive when dark. Every set was checked with
// `checkColors` and has no line that stops the desktop app from painting it.
// To add a color, add it here and to `userConfig` in plugin.json (six-digit hex).
const TINTS: Record<string, Tint> = {
  cyan: {
    light: ['#a7f0fe', '#c6f5ff', '#e2faff'],
    dark: ['#012c33', '#00353d', '#013d46', '#01444e'],
    darkText: ['#eaf2f3', '#cad5d7', '#a9b7ba'],
  },
  teal: {
    light: ['#aff9ec', '#ccfcf3', '#e5fdf8'],
    dark: ['#002e29', '#013630', '#013f38', '#00463f'],
    darkText: ['#ebf2f0', '#cbd5d3', '#aab8b5'],
  },
  mint: {
    light: ['#bdf8d7', '#d4fbe5', '#e9fdf1'],
    dark: ['#002f1c', '#013822', '#014128', '#01482d'],
    darkText: ['#ecf2ee', '#ccd5d0', '#acb8b1'],
  },
  lime: {
    light: ['#d8f2bd', '#e6f7d4', '#f1fbe8'],
    dark: ['#1f2c01', '#253400', '#2c3c03', '#32430b'],
    darkText: ['#eff1eb', '#d1d4cc', '#b2b6ab'],
  },
  yellow: {
    light: ['#f7e8af', '#faf1cb', '#fcf7e4'],
    dark: ['#332400', '#3c2b01', '#453201', '#4d3801'],
    darkText: ['#f3f0ea', '#d6d2ca', '#b9b4a9'],
  },
  pink: {
    light: ['#ffc3dc', '#ffd6e6', '#fee9f1'],
    dark: ['#3f152a', '#491b32', '#53223a', '#5a2840'],
    darkText: ['#f5eef1', '#d9cfd3', '#bdb0b5'],
  },
  lavender: {
    light: ['#dbc9fe', '#e6dbff', '#f2ecff'],
    dark: ['#2c1d43', '#34244d', '#3c2a58', '#43315f'],
    darkText: ['#f1eff5', '#d4d1d9', '#b5b2bd'],
  },
  sky: {
    light: ['#a3dfff', '#c3eaff', '#e0f4ff'],
    dark: ['#002b3c', '#003347', '#013b52', '#01425b'],
    darkText: ['#ebf1f5', '#cbd4d9', '#abb6bd'],
  },
}

const COLORS = Object.keys(TINTS)
const MODES = ['system', 'light', 'dark'] as const
type Mode = (typeof MODES)[number]

const DEFAULT_COLOR = 'cyan'
const DEFAULT_MODE: Mode = 'system'

const PLUGIN = 'selection-tint'
const PANE = 'selection-tint'
const COMMAND = 'tint'

const isMode = (value: unknown): value is Mode =>
  typeof value === 'string' && (MODES as readonly string[]).includes(value)

const isColor = (value: unknown): value is string =>
  typeof value === 'string' && COLORS.includes(value)

const lookFor = (color: string, mode: Mode): ThemeSetArgs => {
  const tint = TINTS[color] ?? TINTS[DEFAULT_COLOR]

  if (tint === undefined) {
    return {}
  }

  const { theme } = makeColors({
    label: 'Selection tint',
    id: 'selection-tint',
    light: {
      gray: {
        anchors: {
          'surface-0': tint.light[0],
          'surface-1': tint.light[1],
          'surface-2': tint.light[2],
          'text-primary': '#0b0b0b',
          'text-secondary': '#2f2f2f',
          'text-muted': '#474747',
        },
      },
    },
    dark: {
      gray: {
        anchors: {
          'surface-0': tint.dark[0],
          'surface-1': tint.dark[1],
          'surface-2': tint.dark[2],
          'surface-3': tint.dark[3],
          'text-primary': tint.darkText[0],
          'text-secondary': tint.darkText[1],
          'text-muted': tint.darkText[2],
        },
      },
    },
  })

  // Both halves are always given, so "system" keeps following the app's own
  // light/dark switch. "light" or "dark" pins the app to that mode.
  return mode === 'system' ? { colors: theme } : { colors: theme, overrideColorScheme: mode }
}

const label = (word: string): string => word.charAt(0).toUpperCase() + word.slice(1)

async function applyTheme($: EngineInterface, color: string, mode: Mode): Promise<void> {
  const set = await $.theme.set(lookFor(color, mode))

  if (!set.isDrawn) {
    $.ui.status(set.reason)
  }
}

// A pick is saved to the plugin's settings (the values /config shows). Where
// the app refuses that write, it is kept in the plugin's own store instead,
// and the store then wins over the settings at the next session start.
async function savePick($: EngineInterface, field: 'color' | 'mode', value: string): Promise<void> {
  const written = await $.config.set({ key: `${PLUGIN}.${field}`, value })

  if ('deny' in written && written.deny !== undefined) {
    await $.store.set(field, value)
  } else {
    await $.store.delete(field)
  }
}

export const register: Register = (on, options) => {
  let color = isColor(options.color) ? options.color : DEFAULT_COLOR
  let mode: Mode = isMode(options.mode) ? options.mode : DEFAULT_MODE

  on('session.start', async ($, e, next) => {
    const storedColor = await $.store.get('color')
    const storedMode = await $.store.get('mode')

    if (isColor(storedColor)) {
      color = storedColor
    }

    if (isMode(storedMode)) {
      mode = storedMode
    }

    await $.command.register({
      name: COMMAND,
      description: 'Pick the selection-tint color and light or dark mode',
      immediate: true,
    })
    await applyTheme($, color, mode)

    return next(e)
  })

  on('command.run', { command: COMMAND }, async $ => {
    const opened = await $.ui.open({ id: PANE, title: 'Selection tint', focus: true, closeOnEscape: true, rows: 8 })

    return { text: opened.isPlaced ? 'Selection tint panel opened.' : `The panel could not open: ${opened.reason}` }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, ($, e) => {
    const { Box, Select, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column" gap={1}>
        <Select
          key="color"
          label="Color"
          autoFocus
          value={color}
          options={COLORS.map(value => ({ value, label: label(value) }))}
          onSelect={value => {
            if (!isColor(value)) {
              return
            }
            color = value
            void applyTheme($, color, mode).then(() => savePick($, 'color', value))
          }}
        />
        <Select
          key="mode"
          label="Mode"
          value={mode}
          options={MODES.map(value => ({ value, label: value === 'system' ? 'System (follow the app)' : label(value) }))}
          onSelect={value => {
            if (!isMode(value)) {
              return
            }
            mode = value
            void applyTheme($, color, mode).then(() => savePick($, 'mode', value))
          }}
        />
        <Text dimColor>Changes apply at once and are kept for new sessions. Esc closes this panel.</Text>
      </Box>
    )
  })
}
