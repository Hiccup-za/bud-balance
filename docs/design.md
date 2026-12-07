# Bud Balance — Premium redesign spec

## Concept

Bud Balance reads like a calm South African finance app for personal stash economics: one confident spend number up front, dense stash telemetry beneath, and a signature dither wave when you log work. Pixel texture is atmosphere and feedback — not wallpaper — so the UI stays legible at phone scale.

## Type scale

| Role | Face | Size / line-height | Usage |
|------|------|-------------------|--------|
| Hero money | Silkscreen | 28px / 1.15 | Month-to-date ZAR on Home |
| Pixel stat | Silkscreen | 14–16px / 1.25 | Chart tooltip, short section tags |
| Pixel label | Silkscreen | 12px / 1.35 | Tab-adjacent tags only; never below 12px |
| Title | Geist | 20px / 1.25 / 600 | Stash name, screen titles (sans) |
| Body | Geist | 15px / 1.5 / 400 | Paragraphs, timeline rows |
| Label | Geist | 12px / 1.35 / 600, +0.06em tracking, uppercase | Field labels, stat captions |
| Tab label | Geist | 12px / 1.2 / 500 | Bottom navigation |

Money in sans uses `font-variant-numeric: tabular-nums`. Hero and chart headline amounts use Silkscreen.

## Spacing (4/8 scale)

4, 8, 12, 16, 24, 32, 40, 48 px. Page gutters 16px mobile; section gaps 24px. Stat grids 12px internal.

## Colour & elevation

| Token | Value | Role |
|-------|-------|------|
| `--bb-canvas` | `#060708` | App background |
| `--bb-surface-1` | `#0c0e11` | Raised panels |
| `--bb-surface-2` | `#13161c` | Grouped list inset |
| `--bb-hairline` | `rgba(255,255,255,0.07)` | Separators only |
| `--bb-accent` | `#4db87a` | Primary actions |
| `--bb-text` | `#eceff3` | Primary text |
| `--bb-text-muted` | `#8a919c` | Secondary |

Wave bands (leading → trailing): amber `#ffb25c`, gold `#ffc818`, peach `#ffb07c`, rose `#ea66a0`, purple `#b22ce4`, periwinkle `#9ca0ff`, sky `#7ec2ff`, cyan `#80d8ee`, green `#5cb87f`.

Depth comes from surface tone shifts, not borders. Hairlines only on list rows and inputs.

## Screen layout & focal points

| Screen | Focal point | Why |
|--------|-------------|-----|
| **Home** | Living dither field + huge MTD ZAR | Answers “what am I spending?” in one glance |
| **Active stash module** | Dense 2×2 stats + single Log session CTA | Action without form noise |
| **History** | Dot-matrix spend chart (visitors style) | Pattern of spend over time |
| **Timeline** | Tight rows under sticky day headers | Scannable chronology |
| **Stashes** | Grouped list, active row highlighted | Inventory, not card stack |
| **Settings** | Grouped backup + danger sections | Utility lists |

## Motion

| Moment | Duration | Easing | Notes |
|--------|----------|--------|-------|
| Log session wave | 150ms gather + 1300ms swell | ease-out power ~2.1 | 3px cells; rainbow band 56px; origin at button |
| Confirm hold | 6s auto-revert | — | Done reverses wave |
| Card press | 982 scale | springy | During gather |
| Ambient hero | 12s cycle | linear phase | Slow, low alpha |
| Reduced motion | instant | — | Skip canvas; swap state |

Content cross-fade hidden under peak wave coverage; confirmation resolves as pixels drain.