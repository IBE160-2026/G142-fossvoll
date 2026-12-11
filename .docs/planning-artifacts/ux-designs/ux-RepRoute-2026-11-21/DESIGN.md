---
name: RepRoute
description: 'Cozy 16-bit workout game for gym beginners. Pikselstua pixel art across the whole app, Kanelhøst palette, light mode only, one theme.'
status: final
sources:
  - '{planning_artifacts}/prds/prd-Your Gym-2026-11-20/prd.md'
  - '{planning_artifacts}/briefs/brief-Your Gym-2026-10-18/brief.md'
  - '{planning_artifacts}/briefs/brief-Your Gym-2026-10-18/addendum.md'
  - '{planning_artifacts}/research/market-gym-independent-workout-app-willingness-2026-11-19/research.md'
updated: 2026-12-04
colors:
  # ---- Kanelhøst: the default and only UI palette (light mode only) ----
  # Surfaces
  surface-wall: '{colors.room-wall-kanelhost}'                # '#C4734A'
  surface-wall-stripe: '{colors.room-wall-kanelhost-stripe}'  # '#B86942'
  surface-card: '#FFF4E4'
  surface-card-inset: '#EBCDA6'
  surface-card-bevel: '#FFFFFF'
  field: '#FFFFFF'                    # derived by role from the Pikselstua UI kit
  # Ink + outline
  ink: '#2B1C17'
  ink-muted: '#7A4E3C'
  outline: '#2B1C17'
  drop: '#2B1C174D'                   # 30 % outline, hard 3 px drop under raised boxes
  # Bars (HUD, header, tab bar)
  bar: '#1D4A4C'
  bar-highlight: '#2E6466'
  bar-edge: '#11302F'
  on-bar: '#FFF4E4'
  on-bar-muted: '#BFE0D9'
  nav-active: '#F6C13C'
  nav-active-frame: '#0F2E2F'
  # Actions
  primary: '#1C6B66'
  primary-bevel-light: '#3E948D'
  primary-bevel-dark: '#114642'
  on-primary: '#FFF4E4'
  primary-label-shadow: '#114642'
  secondary: '#FFF4E4'
  on-secondary: '#2B1C17'
  disabled: '#E6DCD3'                 # carried from Pikselstua UI kit
  disabled-bevel-light: '#F1EAE3'
  disabled-bevel-dark: '#CDBFB4'
  disabled-outline: '#A3939A'
  on-disabled: '#7E6E74'
  focus-ring: '#11302F'               # inner tone of the two-tone ring
  focus-ring-halo: '#FFF4E4'          # outer tone; one of the two reaches >= 3:1 on every surface
  focus-ring-on-bar: '#F6C13C'        # focus-ring is 1.44:1 on bar
  control-selected: '#A8DCCD'         # selected chip/segment fill
  control-selected-inset: '#5DAE9A'
  stepper-button: '#F0CFA3'           # Kanelhøst wood-light
  stepper-button-bevel-dark: '#D3A06B'
  # Accent + status
  accent: '#5DAE9A'
  accent-light: '#A8DCCD'
  accent-dark: '#36806F'
  notice: '#E2553C'                   # graphics only ("!" emote); never behind text (ink 4.37:1)
  notice-light: '#F59C84'             # every coral surface that carries text: ink 7.78:1
  notice-dark: '#B33B27'              # reserved; cream on it 5.41:1
  xp: '#F6C13C'
  xp-light: '#FFE38E'
  xp-dark: '#C88E17'
  new-tag: '#FFE38E'                  # "ny!" tag on a suggested stepper value; ink 12.98:1
  xp-track: '#11302F'
  xp-track-shade: '#0A1E1E'
  xp-frame-on-bar: '#BFE0D9'
  heart: '#F2797E'
  rest: '#EEE4F3'
  rest-inset: '#CDB6DD'
  moon: '#A98BC9'
  moon-light: '#D9C8E9'
  # Streak calendar
  cal-today: '#FFE38E'
  cal-empty: '#FFF4E4'
  cal-empty-inset: '#E8C79E'
  cal-future-inset: '#EED3B0'
  divider: '#E8C79E'
  # ---- Buddy: fixed art colours, never re-paletted (names match the tables in Colors) ----
  buddy-outline: '#3B2A2F'
  buddy-rim: '#FFF4E4'                # S4 rim; also the rim on Machine Station sprites
  buddy-floor-shadow: '#3B2A2F33'
  buddy-skin-fersken-highlight: '#FFD9BC'
  buddy-skin-fersken: '#F6B48C'
  buddy-skin-fersken-shade: '#DE8F6E'
  buddy-skin-fersken-limb: '#EE9C78'
  buddy-skin-fersken-belly: '#FFE6CF'
  buddy-skin-fersken-cheek: '#FF8FA0'
  buddy-skin-dyp-brun-highlight: '#BE8A68'
  buddy-skin-dyp-brun: '#9A6346'
  buddy-skin-dyp-brun-shade: '#76483A'
  buddy-skin-dyp-brun-limb: '#875538'
  buddy-skin-dyp-brun-belly: '#B07E5A'
  buddy-skin-dyp-brun-cheek: '#DB6F7C'
  buddy-skin-lys-highlight: '#FFF4EA'
  buddy-skin-lys: '#FFE0C8'
  buddy-skin-lys-shade: '#EDB898'
  buddy-skin-lys-limb: '#F5C6A6'
  buddy-skin-lys-belly: '#FFF6EE'
  buddy-skin-lys-cheek: '#FF9FAE'
  buddy-skin-gyllen-highlight: '#F2CC9E'
  buddy-skin-gyllen: '#DDA470'
  buddy-skin-gyllen-shade: '#B97F4F'
  buddy-skin-gyllen-limb: '#CC9160'
  buddy-skin-gyllen-belly: '#F2D3B0'
  buddy-skin-gyllen-cheek: '#F0857C'
  buddy-skin-lavendel-highlight: '#F1EBFC'
  buddy-skin-lavendel: '#DCD0F5'
  buddy-skin-lavendel-shade: '#B9A3E6'
  buddy-skin-lavendel-limb: '#C9B8EE'
  buddy-skin-lavendel-belly: '#F4EFFC'
  buddy-skin-lavendel-cheek: '#FF9FB8'
  buddy-hair-brun: '#8A5A44'
  buddy-hair-brun-highlight: '#BB835C'
  buddy-hair-svart: '#4E3A44'
  buddy-hair-svart-highlight: '#77596A'
  buddy-hair-blond: '#E9B44C'
  buddy-hair-blond-highlight: '#FFE79A'
  buddy-hair-plomme: '#7A5A9E'
  buddy-hair-plomme-highlight: '#A98DD0'
  buddy-headband: '#5FBF9F'
  buddy-headband-highlight: '#A9E6D2'
  buddy-headband-knot: '#3F9A80'
  buddy-shoes: '#F07E62'
  buddy-sole: '#FFF6E8'
  buddy-mouth: '#D9566A'
  buddy-bottle: '#BFE3F0'
  buddy-bottle-highlight: '#E8F6FB'
  buddy-bottle-cap: '#3F9A80'
  buddy-bottle-label: '#5FBF9F'
  # ---- Room: default Kanelhøst room set (aliases of the kanelhost option tokens below) ----
  room-wall-top: '{colors.room-wall-top-kanelhost}'
  room-wall-top-highlight: '{colors.room-wall-top-kanelhost-highlight}'
  room-wainscot: '{colors.room-wainscot-kanelhost}'
  room-wainscot-shade: '{colors.room-wainscot-kanelhost-shade}'
  room-base: '#8E5530'
  room-floor-light: '{colors.room-floor-kanelhost-light}'
  room-floor: '{colors.room-floor-kanelhost}'
  room-floor-shadow: '{colors.room-floor-kanelhost-shadow}'
  room-floor-seam: '{colors.room-floor-kanelhost-seam}'
  room-rug: '#A8DCCD'
  sky-day: '#BCD9E0'
  sky-evening: '#F5A3A0'              # from Bærkveld glass ramp
  sky-night: '#2B3A66'                # from Nattøkt glass ramp
  # ---- Room customization: free plain-colour wall + floor options (patterns are Premium) ----
  # Full ramps per option; names match the Room options table. A wall option = wall, stripe, wall top, wainscot.
  room-wall-kanelhost: '#C4734A'
  room-wall-kanelhost-stripe: '#B86942'
  room-wall-top-kanelhost: '#1D4A4C'
  room-wall-top-kanelhost-highlight: '#2E6466'
  room-wainscot-kanelhost: '#E2AE45'
  room-wainscot-kanelhost-shade: '#C99634'
  room-wall-pikselstua: '#FCEBD2'
  room-wall-pikselstua-stripe: '#F6DFC2'
  room-wall-top-pikselstua: '#5B4049'
  room-wall-top-pikselstua-highlight: '#7A5A62'
  room-wainscot-pikselstua: '#A9DCC8'
  room-wainscot-pikselstua-shade: '#8CCBB4'
  room-wall-skogshytta: '#2E4A3A'
  room-wall-skogshytta-stripe: '#294333'
  room-wall-top-skogshytta: '#3A2A1E'
  room-wall-top-skogshytta-highlight: '#56402C'
  room-wainscot-skogshytta: '#8A5E38'
  room-wainscot-skogshytta-shade: '#744D2C'
  room-wall-baerkveld: '#682A48'
  room-wall-baerkveld-stripe: '#5D2540'
  room-wall-top-baerkveld: '#3A1530'
  room-wall-top-baerkveld-highlight: '#56234A'
  room-wainscot-baerkveld: '#C9708E'
  room-wainscot-baerkveld-shade: '#B35F7C'
  room-wall-nattokt: '#1F2840'
  room-wall-nattokt-stripe: '#1B2338'
  room-wall-top-nattokt: '#11172A'
  room-wall-top-nattokt-highlight: '#232D47'
  room-wainscot-nattokt: '#2A4552'
  room-wainscot-nattokt-shade: '#233B47'
  # A floor option = the four-tone floor ramp (light, base, shadow, seam).
  room-floor-kanelhost-light: '#E6B27A'
  room-floor-kanelhost: '#D79C5F'
  room-floor-kanelhost-shadow: '#C78A51'
  room-floor-kanelhost-seam: '#B57A45'
  room-floor-pikselstua-light: '#F0C79C'
  room-floor-pikselstua: '#E8B98A'
  room-floor-pikselstua-shadow: '#D9A576'
  room-floor-pikselstua-seam: '#CF9A6A'
  room-floor-skogshytta-light: '#AE754A'
  room-floor-skogshytta: '#9C6640'
  room-floor-skogshytta-shadow: '#8A5837'
  room-floor-skogshytta-seam: '#7A4C2E'
  room-floor-baerkveld-light: '#AC6352'
  room-floor-baerkveld: '#9A5546'
  room-floor-baerkveld-shadow: '#884A3D'
  room-floor-baerkveld-seam: '#763F33'
  room-floor-nattokt-light: '#7A5640'
  room-floor-nattokt: '#6A4A36'
  room-floor-nattokt-shadow: '#5C3F2E'
  room-floor-nattokt-seam: '#4E3527'
typography:
  # Pixel font: Pixelify Sans (SIL OFL 1.1, Google Fonts); see Typography in the body.
  # fontSize is always the CSS font-size (what WCAG measures). capHeight is the design target for the
  # pixel styles (Typography → Rules). Contrast class per style: Colors → Contrast.
  pixel-hero:
    fontFamily: '"Pixelify Sans", Verdana, sans-serif'
    fontSize: 30px
    capHeight: 21px
    fontWeight: '400'
    lineHeight: '1.1'
    letterSpacing: 3px
  pixel-label:
    fontFamily: '"Pixelify Sans", Verdana, sans-serif'
    fontSize: 20px
    capHeight: 14px
    fontWeight: '400'
    lineHeight: '1.1'
    letterSpacing: 2px
  # Readable font: everything with sentences, data numbers or mixed case.
  title:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 17px
    fontWeight: '700'
    lineHeight: '1.25'
  sheet-title:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 19px
    fontWeight: '700'
    lineHeight: '1.2'
  card-title:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 18px
    fontWeight: '700'
    lineHeight: '1.2'
  speech:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 14px
    fontWeight: '700'
    lineHeight: '1.45'
  body:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 14px
    fontWeight: '700'
    lineHeight: '1.4'
  caption:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 13px
    fontWeight: '400'
    lineHeight: '1.45'
  label-caps:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 12px
    fontWeight: '700'
    lineHeight: '1.4'
    letterSpacing: 0.06em
  button:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 15px
    fontWeight: '700'
    lineHeight: '1.2'
  chip:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 13px
    fontWeight: '700'
    lineHeight: '1.2'
  input:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.2'
  tab-label:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 12px
    fontWeight: '700'
    lineHeight: '1.15'
  value-lg:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 28px
    fontWeight: '700'
    lineHeight: '1'
    letterSpacing: -0.02em
  value-xl:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 30px
    fontWeight: '700'
    lineHeight: '1.1'
  level:
    fontFamily: 'Verdana, Geneva, "DejaVu Sans", sans-serif'
    fontSize: 22px
    fontWeight: '700'
    lineHeight: '1.05'
rounded:
  none: 0px
  notch: 3px          # a cut corner (one UI pixel), not a radius
spacing:
  px: 3px             # one UI pixel: every outline, bevel, notch, inset
  art-room: 3px       # one art pixel in rooms, sheets, onboarding (3x)
  art-dashboard: 6px  # one art pixel in the Hjem scene (6x)
  '1': 3px
  '2': 6px
  '3': 9px
  '4': 12px
  '5': 16px
  '6': 24px
  gutter-mobile: 16px
  gutter-wide: 24px
  card-gap: 12px
  hit-min: 44px
  # Control sizes below are MIN-heights: boxes grow with text size and zoom; only pixel art stays fixed.
  button-primary-height: 60px
  button-secondary-height: 48px
  chip-height: 38px                 # + 2 x 3px outline = 44px hit area
  tab-bar-height: 78px
  xp-bar-height: 21px
  pip: 24px                         # visual square; hit area extends to hit-min
  joystick: 128px                   # the 32 art px Joystick at 4×
  level-badge-width: 56px
  level-badge-height: 46px
  cal-cell-width: 26px
  cal-cell-height: 24px
  text-field-height: 50px
  toggle-width: 66px
  toggle-height: 36px
  mini-map-square: 18px             # visual square; each square has a hit-min target
  step-square: 12px
  tab-active-indicator: 6px         # mustard bar above (bottom bar) or beside (rail) the active tab
  rail-width: 96px                  # desktop left rail
  docked-sheet-width: 360px         # desktop / landscape docked Logging sheet
  reflow-min: 320px                 # narrowest width every screen must work at without horizontal scroll
  bp-short: 480px                   # viewport HEIGHT below which the Logging sheet docks beside the room
  buddy-sprite-width: 24px          # art pixels
  buddy-sprite-height: 32px         # art pixels
  buddy-room-width: 72px
  buddy-room-height: 96px
  buddy-dashboard-width: 144px
  buddy-dashboard-height: 192px
  scene-dashboard-height: 192px     # 32 art px at 6x; shortened so START ØKT fits 375 x 812
  bp-tablet: 600px
  bp-desktop: 1024px
components:
  rpg-box:
    background: '{colors.surface-card}'
    inset: '{colors.surface-card-inset}'
    outline: '{colors.outline}'
    outline-width: '{spacing.px}'
    corner: '{rounded.notch}'
    drop: '{colors.drop}'
  speech-box:
    background: '{colors.surface-card}'
    foreground: '{colors.ink}'
    text: '{typography.speech}'
    name-tag-background: '{colors.notice-light}'
    name-tag-foreground: '{colors.ink}'
    name-tag-label: '{typography.pixel-label}'
    more-indicator: '{colors.ink}'
  choice-dialog:
    background: '{colors.surface-card}'
    foreground: '{colors.ink}'
    cursor: '{colors.ink}'
    selected-background: '{colors.control-selected}'
    text: '{typography.body}'
    option-min-height: '{spacing.hit-min}'
  button-primary:
    background: '{colors.primary}'
    foreground: '{colors.on-primary}'
    bevel-light: '{colors.primary-bevel-light}'
    bevel-dark: '{colors.primary-bevel-dark}'
    label-shadow: '{colors.primary-label-shadow}'
    outline: '{colors.outline}'
    min-height: '{spacing.button-primary-height}'
    label: '{typography.pixel-hero}'
    label-narrow: '{typography.pixel-label}'
    radius: '{rounded.notch}'
    caption-strip: '{colors.surface-card}'
    caption-foreground: '{colors.ink}'
    caption: '{typography.caption}'
  button-secondary:
    background: '{colors.secondary}'
    foreground: '{colors.on-secondary}'
    bevel-light: '{colors.surface-card-bevel}'
    bevel-dark: '{colors.surface-card-inset}'
    outline: '{colors.outline}'
    min-height: '{spacing.button-secondary-height}'
    label: '{typography.button}'
  button-disabled:
    background: '{colors.disabled}'
    foreground: '{colors.on-disabled}'
    bevel-light: '{colors.disabled-bevel-light}'
    bevel-dark: '{colors.disabled-bevel-dark}'
    outline: '{colors.disabled-outline}'
  icon-button:
    size: '{spacing.hit-min}'
    foreground-on-bar: '{colors.on-bar}'
    foreground-on-card: '{colors.ink}'
  text-link:
    foreground: '{colors.ink}'
    text: '{typography.body}'
    min-height: '{spacing.hit-min}'
  focus-ring:
    color: '{colors.focus-ring}'
    halo: '{colors.focus-ring-halo}'
    color-on-bar: '{colors.focus-ring-on-bar}'
    width: '{spacing.px}'
    halo-width: '{spacing.px}'
    offset: '{spacing.1}'
  header-bar:
    background: '{colors.bar}'
    highlight: '{colors.bar-highlight}'
    edge: '{colors.bar-edge}'
    foreground: '{colors.on-bar}'
    muted: '{colors.on-bar-muted}'
    title: '{typography.title}'
  tab-bar:
    background: '{colors.bar}'
    highlight: '{colors.bar-highlight}'
    foreground: '{colors.on-bar}'
    active: '{colors.nav-active}'
    active-frame: '{colors.nav-active-frame}'
    active-indicator: '{colors.nav-active}'
    active-indicator-size: '{spacing.tab-active-indicator}'
    edge: '{colors.bar-edge}'
    label: '{typography.tab-label}'
    min-height: '{spacing.tab-bar-height}'
    rail-width: '{spacing.rail-width}'
  xp-bar:
    track: '{colors.xp-track}'
    track-shade: '{colors.xp-track-shade}'
    fill: '{colors.xp}'
    fill-light: '{colors.xp-light}'
    fill-dark: '{colors.xp-dark}'
    frame: '{colors.outline}'
    frame-on-bar: '{colors.xp-frame-on-bar}'
    height: '{spacing.xp-bar-height}'
  level-badge:
    background: '{colors.xp-light}'
    bevel-dark: '{colors.xp-dark}'
    foreground: '{colors.ink}'
    number: '{typography.level}'
    label: '{typography.label-caps}'
    min-width: '{spacing.level-badge-width}'
    min-height: '{spacing.level-badge-height}'
  weekly-goal-pip:
    size: '{spacing.pip}'
    background: '{colors.surface-card}'
    background-done: '{colors.accent}'
    bevel-light-done: '{colors.accent-light}'
    bevel-dark-done: '{colors.accent-dark}'
    check: '{colors.ink}'
    outline: '{colors.outline}'
  streak-calendar:
    trained: '{colors.accent}'
    trained-inset: '{colors.accent-dark}'
    rest-day: '{colors.cal-empty}'
    rest-day-inset: '{colors.cal-empty-inset}'
    today: '{colors.cal-today}'
    today-inset: '{colors.outline}'
    future-inset: '{colors.cal-future-inset}'
    future-hatch: '{colors.cal-empty-inset}'
    rest-week: '{colors.rest}'
    rest-week-inset: '{colors.rest-inset}'
    moon: '{colors.moon}'
    glyph: '{colors.ink}'
    label: '{typography.label-caps}'
    streak-line: '{typography.body}'
    best-streak: '{typography.caption}'
    cell-width: '{spacing.cal-cell-width}'
    cell-height: '{spacing.cal-cell-height}'
  chip:
    background: '{colors.surface-card}'
    background-selected: '{colors.control-selected}'
    foreground: '{colors.ink}'
    inset: '{colors.surface-card-inset}'
    inset-selected: '{colors.control-selected-inset}'
    outline: '{colors.outline}'
    min-height: '{spacing.chip-height}'
    text: '{typography.chip}'
  segmented:
    background: '{colors.surface-card}'
    background-selected: '{colors.control-selected}'
    foreground: '{colors.ink-muted}'
    foreground-selected: '{colors.ink}'
    min-height: '{spacing.hit-min}'
    text: '{typography.chip}'
  stepper:
    background: '{colors.surface-card}'
    button: '{colors.stepper-button}'
    button-bevel-light: '{colors.surface-card-bevel}'
    button-bevel-dark: '{colors.stepper-button-bevel-dark}'
    button-size: '{spacing.hit-min}'
    value: '{typography.value-lg}'
    unit: '{typography.label-caps}'
    new-tag: '{colors.new-tag}'
    new-tag-foreground: '{colors.ink}'
    new-tag-outline: '{colors.outline}'
    new-tag-text: '{typography.chip}'
    stack-below: '{spacing.docked-sheet-width}'
  text-field:
    background: '{colors.field}'
    foreground: '{colors.ink}'
    inset: '{colors.surface-card-inset}'
    outline: '{colors.outline}'
    text: '{typography.input}'
    label: '{typography.body}'
    placeholder: '{colors.ink-muted}'
    error-foreground: '{colors.ink}'
    error-icon: '{colors.notice}'
    error-text: '{typography.caption}'
    min-height: '{spacing.text-field-height}'
  toggle:
    off: '{colors.stepper-button}'
    on: '{colors.accent}'
    knob: '{colors.surface-card}'
    knob-outline: '{colors.outline}'
    outline: '{colors.outline}'
    state-label: '{typography.caption}'
    width: '{spacing.toggle-width}'
    height: '{spacing.toggle-height}'
  logging-sheet:
    background: '{colors.surface-card}'
    foreground: '{colors.ink}'
    inset: '{colors.surface-card-inset}'
    edge: '{colors.outline}'
    title: '{typography.sheet-title}'
    meta: '{typography.body}'
    caption: '{typography.caption}'
    action: '{components.button-primary}'
    docked-width: '{spacing.docked-sheet-width}'
  set-pip:
    size: '{spacing.pip}'
    hit: '{spacing.hit-min}'
    done: '{colors.accent}'
    now: '{colors.xp}'
    todo: '{colors.cal-empty}'
    glyph: '{colors.ink}'
    outline: '{colors.outline}'
  machine-station-tag:
    background: '{colors.surface-card}'
    background-done: '{colors.accent-light}'
    foreground: '{colors.ink}'
    outline: '{colors.outline}'
    badge-done: '{colors.accent}'
    badge-next: '{colors.notice-light}'
    badge-later: '{colors.stepper-button}'
    text: '{typography.label-caps}'
    min-height: '{spacing.hit-min}'
    sprite-outline: '{colors.outline}'
    sprite-rim: '{colors.buddy-rim}'
    shared-edge: '{colors.surface-card}'
    shared-edge-outline: '{colors.outline}'
  next-marker:
    background: '{colors.surface-card}'
    foreground: '{colors.ink}'
    outline: '{colors.outline}'
    label: '{typography.pixel-label}'
  mini-map:
    done: '{colors.accent}'
    next: '{colors.notice-light}'
    later: '{colors.stepper-button}'
    glyph: '{colors.ink}'
    outline: '{colors.outline}'
    bracket: '{colors.on-bar}'
    square: '{spacing.mini-map-square}'
    hit: '{spacing.hit-min}'
  joystick:
    size: '{spacing.joystick}'
    base: '{colors.surface-card}'
    knob: '{colors.secondary}'
    outline: '{colors.outline}'
  walk-path:
    footstep: '{colors.surface-card}'
    footstep-outline: '{colors.outline}'
    target-bracket: '{colors.surface-card}'
    target-bracket-outline: '{colors.outline}'
  emote-bubble:
    background: '{colors.surface-card}'
    outline: '{colors.outline}'
    tip: '{colors.notice}'
    heart: '{colors.heart}'
    heart-outline: '{colors.outline}'
    sad: '{colors.ink-muted}'
    hit: '{spacing.hit-min}'
  buddy:
    outline: '{colors.buddy-outline}'
    rim: '{colors.buddy-rim}'
    floor-shadow: '{colors.buddy-floor-shadow}'
    strength-glow: '{colors.xp}'
    room-size: '{spacing.buddy-room-height}'
    dashboard-size: '{spacing.buddy-dashboard-height}'
  xp-pop:
    background: '{colors.xp-light}'
    foreground: '{colors.ink}'
    inset: '{colors.xp}'
    number: '{typography.button}'
    label: '{typography.pixel-label}'
  level-up-card:
    background: '{colors.xp-light}'
    foreground: '{colors.ink}'
    bevel-dark: '{colors.xp-dark}'
    headline: '{typography.pixel-hero}'
    headline-narrow: '{typography.pixel-label}'
    summary: '{typography.body}'
    xp-total: '{typography.value-lg}'
  progress-chart:
    line: '{colors.accent-dark}'
    marker: '{colors.accent-dark}'
    bar: '{colors.accent}'
    bar-outline: '{colors.outline}'
    goal-line: '{colors.ink}'
    grid: '{colors.divider}'
    value-label: '{colors.ink}'
    axis-label: '{colors.ink-muted}'
    axis-text: '{typography.caption}'
    tooltip-background: '{colors.surface-card}'
    tooltip-foreground: '{colors.ink}'
    tooltip-outline: '{colors.outline}'
    table-row: '{components.set-row}'
  history-row:
    background: '{colors.field}'
    foreground: '{colors.ink}'
    inset: '{colors.cal-future-inset}'
    title: '{typography.body}'
    meta: '{typography.caption}'
    min-height: '{spacing.hit-min}'
  how-to-button:
    background: '{colors.rest}'
    foreground: '{colors.ink}'
    bevel-dark: '{colors.moon}'
    size: '{spacing.pip}'
    hit: '{spacing.hit-min}'
  how-to-view:
    background: '{colors.surface-card}'
    scrim: '{colors.drop}'
    title: '{typography.sheet-title}'
    disclaimer: '{typography.caption}'
    buddy-scale: '{spacing.art-dashboard}'
  finish-questions-card:
    background: '{colors.surface-card}'
    question: '{typography.body}'
    skip: '{components.text-link}'
  room-scene:
    wall: '{colors.surface-wall}'
    wall-top: '{colors.room-wall-top}'
    wainscot: '{colors.room-wainscot}'
    floor: '{colors.room-floor}'
    sky-day: '{colors.sky-day}'
    sky-evening: '{colors.sky-evening}'
    sky-night: '{colors.sky-night}'
    dashboard-height: '{spacing.scene-dashboard-height}'
  garderobe:
    rug: '{colors.room-rug}'
    sign: '{typography.pixel-label}'
    sign-background: '{colors.surface-card}'
    sign-foreground: '{colors.ink}'
    sign-outline: '{colors.outline}'
  split-option-card:
    background: '{colors.surface-card}'
    foreground: '{colors.ink}'
    title: '{typography.card-title}'
    action: '{components.button-secondary}'
  exercise-row:
    background: '{colors.surface-card}'
    foreground: '{colors.ink}'
    title: '{typography.body}'
    meta: '{typography.caption}'
    min-height: '{spacing.hit-min}'
    move-button: '{components.icon-button}'
    remove-button: '{components.button-secondary}'
    remove-min-size: '{spacing.hit-min}'
    confirm-question: '{typography.body}'
    confirm-safe-selected: '{colors.control-selected}'
  thinking-indicator:
    bubble: '{colors.surface-card}'
    dots: '{colors.ink}'
  offline-indicator:
    icon: '{colors.on-bar}'
    size: '{spacing.hit-min}'
  toast:
    background: '{colors.accent-light}'
    foreground: '{colors.ink}'
    text: '{typography.body}'
  step-indicator:
    done: '{colors.xp}'
    todo: '{colors.on-bar-muted}'
    square: '{spacing.step-square}'
    text: '{typography.caption}'
  swatch:
    size: '{spacing.hit-min}'
    outline: '{colors.outline}'
    selected-frame: '{colors.ink}'
    tag: '{components.premium-tag}'
  premium-card:
    background: '{colors.xp-light}'
    foreground: '{colors.ink}'
    tag: '{components.premium-tag}'
    text: '{typography.body}'
  premium-tag:
    background: '{colors.notice-light}'
    foreground: '{colors.ink}'
    outline: '{colors.outline}'
    label: '{typography.pixel-label}'
  edge-chip:
    background: '{colors.surface-card}'
    foreground: '{colors.ink}'
    outline: '{colors.outline}'
    text: '{typography.chip}'
    min-height: '{spacing.hit-min}'
  menu-row:
    background: '{colors.surface-card}'
    foreground: '{colors.ink}'
    sub: '{colors.ink-muted}'
    title: '{typography.body}'
    meta: '{typography.caption}'
    divider: '{colors.divider}'
    selected-background: '{colors.control-selected}'
    min-height: '{spacing.hit-min}'
  picker-sheet:
    background: '{colors.surface-card}'
    foreground: '{colors.ink}'
    edge: '{colors.outline}'
    title: '{typography.sheet-title}'
    group-label: '{typography.label-caps}'
    row: '{components.menu-row}'
  exercise-library-sheet:
    background: '{colors.surface-card}'
    foreground: '{colors.ink}'
    edge: '{colors.outline}'
    title: '{typography.sheet-title}'
    search: '{components.text-field}'
    filter: '{components.chip}'
    row: '{components.exercise-row}'
    variant: '{components.segmented}'
  set-row:
    background: '{colors.field}'
    foreground: '{colors.ink}'
    inset: '{colors.cal-future-inset}'
    label: '{typography.label-caps}'
    text: '{typography.body}'
    meta: '{typography.caption}'
    min-height: '{spacing.hit-min}'
---

## Brand & Style

RepRoute is a cozy 16-bit game you carry into the gym. The whole app — rooms, Buddy, Hjem, onboarding, Plan, Fremgang, menus — is drawn as **Pikselstua**: SNES-era cozy farm-sim pixel art with chunky 3× pixels, warm dark-brown outlines (never pure black), plank floors, thick wall tops and notched RPG text boxes. The emotional register stays **Kosekrok**: soft, warm, wholesome but not childish. It should feel like a little place you visit with a friend, never like filling out a spreadsheet.

The palette is **Kanelhøst** — "autumn sun, cinnamon buns and wool socks": terracotta walls, deep teal bars and buttons, mustard XP, oat-cream cards. Text is always dark ink on light cream; color lives in the room and the chrome. One theme, light mode only, no dark-mode toggle.

Life comes from motion: Buddy breathes, blinks, sips from his bottle and cheers. Motion is stepped (2–6 frames), cheap and never blocks a tap.

Visual references (in `mockups/`, explorations in `.working/`): the four key screens in Kanelhøst — [`key-hjem.html`](mockups/key-hjem.html), [`key-gym-room.html`](mockups/key-gym-room.html), [`key-finish.html`](mockups/key-finish.html) and [`key-plan.html`](mockups/key-plan.html); what each mock shows, and the other mocks, are indexed in EXPERIENCE.md (intro and the section that uses each). `app-pikselstua-1`, `buddy-1` and `gym-room-2` are drawn in the earlier Pikselstua baseline palette: map their hex values by role to the Kanelhøst tokens here. Where any mock and this spine disagree, the spine wins.

**Superseded content in the mocks (do not build from it):** `app-pikselstua-1` screen 02 (sad Hjem) shows a "z" emote and an evening-window cue — superseded: sad = the ":(" emote only, no window cue. `app-pikselstua-1` screens 01, 02 and 05 show a cumulative XP model ("320 / 500 XP", "+220 XP → Nivå 5", carry-over "40 / 600 XP") — superseded: the XP bar is per Workout and empty between Workouts; screen 05 also shows Finish and Level-up as separate beats — superseded by one combined Level-up card. `buddy-1` S5 lists "z quiet week" — superseded by ":(". The exploration-era mocks (all except the four `key-*` screens) show the BUDDY tag, next badge and Mini-map next square in `notice` coral and the caption directly on the wall — superseded by `notice-light` and the cream caption strip (Colors).

## Colors

UI chrome is always Kanelhøst. Room customization recolors the room art only (see Room options below).

- **Wall (`#C4734A`, stripe `#B86942`)** is the screen background everywhere — a planked terracotta wall (18 px plank + 6 px stripe). **No text sits directly on the wall** (ink is 4.60:1 on the plank but 4.01:1 on the stripe). The caption under START ØKT and the "Bytt" link sit in a cream caption strip (`{components.button-primary.caption-strip}`, ink 15.07:1). Box outlines on the wall reach 4.60:1 on the plank and 4.01:1 on the stripe.
- **Oat cream (`#FFF4E4`)** is every RPG box, sheet and card, with a `#EBCDA6` inset line and `#FFFFFF` top-left bevel. Almost all reading happens here.
- **Ink (`#2B1C17`)** is body text and the 3 px outline around every box and control. **Muted ink (`#7A4E3C`)** is for sub-lines on cream only — never on the wall (1.98:1).
- **Deep teal bar (`#1D4A4C`)** is the HUD, Header bars and Tab bar, with `#2E6466` highlight and `#11302F` edge. Text on it is `#FFF4E4`, secondary text `#BFE0D9`.
- **Teal primary (`#1C6B66`)** is the one big action per screen (START ØKT, LOGG SETT, FERDIG). Cream pixel label at 5.77:1.
- **Mint accent (`#5DAE9A`)** means done: trained days, weekly-goal pips, finished stations, chart bars. The fill alone is only 2.42:1 on cream, so it always carries an ink outline plus ✓ or ★.
- **Coral** marks Buddy's name tag, the next station and tips. Never an error or failure color. **Coral light (`#F59C84`, `{colors.notice-light}`)** is every coral surface that carries text or a glyph — BUDDY name tag, next-station number badge, Mini-map next square, PREMIUM tag — always with ink (7.78:1). **Coral notice (`#E2553C`, `{colors.notice}`)** is graphics only: the "!" emote (3.45:1 on cream). It never sits behind text (ink at 4.37:1 and cream at 3.45:1 both fail 4.5:1).
- **Mustard XP (`#F6C13C`, light `#FFE38E`, dark `#C88E17`)** is XP fill, Level badge, stars, today's cell and Buddy's temporary strength glow. The XP track is `#11302F`. The **"ny!" tag** has its own token `{colors.new-tag}` (`#FFE38E`, ink 12.98:1), so it can be retuned without touching XP.
- **Lavender rest (`#EEE4F3`, moon `#A98BC9`)** is a rest week. It never stands alone: always the moon icon plus the word "Hvile".
- **Disabled grays and control fills** (`disabled*`, `focus-ring-on-bar`, `control-selected*`, `stepper-button*`) were not rendered in Kanelhøst; they are derived by role from the Pikselstua UI kit. Their ratios in the table below are computed from these hex values.
- **Focus** is two-tone everywhere outside the bars: `{colors.focus-ring}` inside, `{colors.focus-ring-halo}` cream outside, so one of the two tones reaches ≥ 3:1 on every card, wall and floor option (Room surfaces table). Inside bars: `{colors.focus-ring-on-bar}`.

**Buddy's own colors never change** with palette or room: outline `#3B2A2F`, mint headband, coral shoes, chosen skin.

**Rim rule (S4, keyed to wall and floor).** Buddy and every Machine Station sprite get a 1 px `{colors.buddy-rim}` rim, generated from the sprite, whenever their outline falls below 3:1 against **either** the wall set (wall, stripe, wainscot) **or** the floor ramp of the current room. Both are checked because Buddy and the machines stand on the floor in front of the wall, and wall and floor are chosen independently. Result: the rim is **on** when the wall or the floor is Skogshytta, Bærkveld or Nattøkt, and **off** only when both are Kanelhøst or Pikselstua. It is also always on where Buddy is drawn over a bar or a wall top (outline alone: 1.37:1). With the rule applied, outline or rim reaches ≥ 3.30:1 on every room tone (lowest: outline on the Kanelhøst wall set, rim off).

**Window sky** follows real local time: `{colors.sky-day}`, `{colors.sky-evening}`, `{colors.sky-night}`. Only the sky changes, never walls or floor, and the sky never signals Mood (EXPERIENCE.md → Buddy → Mood).

Avoid: red for failure, pure black, gradients on UI surfaces, pastel fills that carry meaning alone, a second theme.

### Contrast (WCAG 2.2 AA, recomputed from hex 2026-11-26)

Thresholds in WCAG terms, measured on CSS font-size (never cap height): **text 4.5:1**; **large text 3:1** only at ≥ 24 px regular or ≥ 18.66 px bold; **UI component boundaries, states and meaningful graphics 3:1**. So `pixel-label` (20 px, 400) is normal text and needs 4.5; only `pixel-hero` (30 px) counts as large.

**Text**

| Pair | Ratio | Needs | Use |
|---|---|---|---|
| `ink` on `surface-card` | 15.07 | 4.5 | All reading text; caption strip under START ØKT; GARDEROBE sign; Edge chip; NESTE marker |
| `ink` on `field` | 16.39 | 4.5 | Inputs, history rows, Set rows |
| `ink-muted` on `surface-card` | 6.48 | 4.5 | Sub-lines, week labels, chart axis labels |
| `ink-muted` on `field` | 7.04 | 4.5 | Placeholder |
| `ink-muted` on `surface-card-inset` | 4.63 | 4.5 | Barely passes; short labels only |
| `ink-muted` on `rest` | 5.71 | 4.5 | "Hvile" in a rest-week row |
| `on-primary` on `primary` | 5.77 | 3.0 (large: `pixel-hero` 30 px) | START ØKT, LOGG SETT, FERDIG; also passes 4.5, so the narrow `pixel-label` fallback is fine |
| `on-bar` on `bar` / `bar-highlight` | 9.04 / 6.17 | 4.5 | Tab labels, header title |
| `on-bar-muted` on `bar` | 6.97 | 4.5 | "til nivå 5" |
| `nav-active` on `bar` | 5.90 | 4.5 | Active tab label |
| `ink` on `notice-light` | 7.78 | 4.5 | BUDDY name tag, next-station badge, Mini-map next ▼, PREMIUM tag |
| `ink` on `xp-light` | 12.98 | 4.5 | Level badge, XP pop, Level-up card, today's cell |
| `ink` on `new-tag` | 12.98 | 4.5 | "ny!" tag on a suggested stepper value (`chip` 13 px bold; ink outline 12.98:1 on cream) |
| `ink` on `accent-light` / `control-selected` / `room-rug` | 10.76 | 4.5 | Toast, selected chip/segment/menu row, done station tag |
| `ink` on `stepper-button` | 11.05 | 4.5 | Stepper − / +, later badge, toggle "Av" track |
| `ink` on `accent` | 6.23 | 4.5 | ✓ and numbers on done cells, pips, badges |
| `ink` on `rest` | 13.29 | 4.5 | How-To "?" |
| `ink-muted` on `control-selected` | 4.62 | 4.5 | Barely passes; selected segments use `ink` instead |
| `on-disabled` on `disabled` | 3.56 | exempt (inactive) | Busy primary button only |

**Non-text (3:1)**

| Pair | Ratio | Use |
|---|---|---|
| `focus-ring` on `surface-card` · `focus-ring-halo` vs `focus-ring` | 12.98 · 12.98 | Two-tone ring; the tones always separate from each other |
| `focus-ring-on-bar` on `bar` / `bar-highlight` | 5.90 / 4.03 | Focus inside bars |
| `outline` on `surface-wall` / stripe | 4.60 / 4.01 | Where a box ends on the wall |
| `xp` on `xp-track` | 8.48 | XP fill |
| `nav-active` indicator on `bar` | 5.90 | Active-tab bar (non-color position cue) |
| `accent` / `notice-light` / `stepper-button` on `bar` | 3.74 / 4.67 / 6.63 | Mini-map done / next / later squares (plus ✓ / ▼ glyphs) |
| `notice` on `surface-card` | 3.45 | "!" emote |
| `accent-dark` on `surface-card` | 4.32 | Chart line and markers (graphic only; value labels in `ink`) |
| `buddy-outline` · `buddy-rim` on `bar` / wall top | 1.37 · 9.04 | Rim always on over bars and wall tops |

**Fails alone, so a second cue is required**

| Pair | Ratio | Second cue |
|---|---|---|
| `accent` on `surface-card` | 2.42 | Ink outline + ✓ or ★ |
| `rest` on `surface-card` · `moon` on `rest` | 1.13 · 2.36 | Moon + the word "Hvile" |
| `heart` on `surface-card` | 2.47 | Ink outline on the heart pixels; decorative (the Set is confirmed elsewhere) |
| `xp` ("now" Set pip) vs `surface-card` | 1.53 | Ink ▶ inside the pip |
| `nav-active` vs `on-bar` (active vs inactive label) · `nav-active-frame` vs `bar` | 1.53 · 1.47 | Active-tab indicator bar + `aria-current`; the frame is decorative |
| `cal-empty-inset` vs `cal-future-inset` | 1.11 | Future cells hatched |
| `control-selected` vs `surface-card` | 1.40 | ☑ / ▶ |
| `accent` vs `stepper-button` (toggle on vs off) · knob vs off | 1.77 · 1.36 | Ink-outlined knob position + "På" / "Av" |
| `accent` vs `notice-light` (Mini-map done vs next) | 1.25 | ✓ vs ▼ |

**Room surfaces** (worst tone of each set: wall set = wall, stripe, wainscot, wainscot shade; floor = four-tone ramp; wall tops always get the rim)

| Option | Two-tone focus ring (wall · floor) | Buddy outline alone (wall · floor) | Outline or rim, rule applied (wall · floor) | Machine sprite, GARDEROBE sign, Edge chip: ink outline or cream (wall · floor) |
|---|---|---|---|---|
| Kanelhøst | 3.76 · 3.92 | 3.30 · 3.74 | 3.30 · 3.74 (rim off) | 4.01 · 4.55 |
| Pikselstua | 7.61 · 5.70 | 7.26 · 5.44 | 7.26 · 5.44 | 8.83 · 6.62 |
| Skogshytta | 5.17 · 3.66 | 1.25 · 1.86 | 5.17 · 3.55 | 5.17 · 4.25 |
| Bærkveld | 3.99 · 4.14 | 1.16 · 1.62 | 3.97 · 4.14 | 3.99 · 4.14 |
| Nattøkt | 9.32 · 5.97 | 1.09 · 1.20 | 9.32 · 5.97 | 9.32 · 5.97 |

Walk-path footsteps and target brackets are cream with a 1 px ink outline, so they read on every floor by the same ink-or-cream rule.

### Room options (free plain colors)

The other four palettes from `color-themes-1.html` survive as free, plain-color wall and floor choices. A wall option recolors wall, stripe, wall top and wainscot as one set; a floor option recolors the four-tone floor ramp. Default: Kanelhøst wall + Kanelhøst floor. Tokens are `room-wall-<option>`, `room-wall-top-<option>`, `room-wainscot-<option>` and `room-floor-<option>`, with the suffixes of the table columns (`-stripe`, `-highlight`, `-shade`, `-light`, `-shadow`, `-seam`) and the slugs in the first column; the `room-*` tokens without a slug alias the default (`kanelhost`) set the room scene renders.

| Option (slug) | Wall · stripe | Wall top · highlight | Wainscot · shade | Floor ramp (light · base · shadow · seam) | Dark option (turns the rim on) |
|---|---|---|---|---|---|
| Kanelhøst (`kanelhost`, default) | `#C4734A` · `#B86942` | `#1D4A4C` · `#2E6466` | `#E2AE45` · `#C99634` | `#E6B27A` `#D79C5F` `#C78A51` `#B57A45` | no |
| Pikselstua (`pikselstua`) | `#FCEBD2` · `#F6DFC2` | `#5B4049` · `#7A5A62` | `#A9DCC8` · `#8CCBB4` | `#F0C79C` `#E8B98A` `#D9A576` `#CF9A6A` | no |
| Skogshytta (`skogshytta`) | `#2E4A3A` · `#294333` | `#3A2A1E` · `#56402C` | `#8A5E38` · `#744D2C` | `#AE754A` `#9C6640` `#8A5837` `#7A4C2E` | yes |
| Bærkveld (`baerkveld`) | `#682A48` · `#5D2540` | `#3A1530` · `#56234A` | `#C9708E` · `#B35F7C` | `#AC6352` `#9A5546` `#884A3D` `#763F33` | yes |
| Nattøkt (`nattokt`) | `#1F2840` · `#1B2338` | `#11172A` · `#232D47` | `#2A4552` · `#233B47` | `#7A5640` `#6A4A36` `#5C3F2E` `#4E3527` | yes |

Machines, furniture and props keep the Kanelhøst art ramps regardless of the wall option, and are drawn with a 1 px `{colors.outline}` art outline plus the Rim rule above. The window sky is never part of an option.

**Premium (mock-up):** patterned wall and floor designs and furniture. Furniture catalog: Sofa, Stol, TV, drawn in Pikselstua at 3× with the Kanelhøst art ramps. Their swatches carry the PREMIUM tag (coral light, ink) and open the Premium mock-up; nothing is applied or bought. Pattern art and colors are not yet drawn.

### Buddy skin ramps (fixed art)

Tokens: `buddy-skin-<skin>-highlight`, `buddy-skin-<skin>` (base), `-shade`, `-limb`, `-belly`, `-cheek`, with skin slugs `fersken`, `dyp-brun`, `lys`, `gyllen`, `lavendel`.

| Skin (slug) | Highlight | Base | Shade | Limb | Belly | Cheek |
|---|---|---|---|---|---|---|
| Fersken (`fersken`, default) | `#FFD9BC` | `#F6B48C` | `#DE8F6E` | `#EE9C78` | `#FFE6CF` | `#FF8FA0` |
| Dyp brun (`dyp-brun`) | `#BE8A68` | `#9A6346` | `#76483A` | `#875538` | `#B07E5A` | `#DB6F7C` |
| Lys (`lys`) | `#FFF4EA` | `#FFE0C8` | `#EDB898` | `#F5C6A6` | `#FFF6EE` | `#FF9FAE` |
| Gyllen (`gyllen`) | `#F2CC9E` | `#DDA470` | `#B97F4F` | `#CC9160` | `#F2D3B0` | `#F0857C` |
| Lavendel (`lavendel`, fantasy) | `#F1EBFC` | `#DCD0F5` | `#B9A3E6` | `#C9B8EE` | `#F4EFFC` | `#FF9FB8` |

| Part | Tokens (base · highlight / extra) |
|---|---|
| Hair Brun · Svart · Blond · Plomme | `buddy-hair-brun` `#8A5A44` · `-highlight` `#BB835C`; `buddy-hair-svart` `#4E3A44` · `#77596A`; `buddy-hair-blond` `#E9B44C` · `#FFE79A`; `buddy-hair-plomme` `#7A5A9E` · `#A98DD0` |
| Headband | `buddy-headband` `#5FBF9F` · `buddy-headband-highlight` `#A9E6D2` · `buddy-headband-knot` `#3F9A80` |
| Shoes | `buddy-shoes` `#F07E62` · `buddy-sole` `#FFF6E8` |
| Mouth (open) | `buddy-mouth` `#D9566A` |
| Bottle | `buddy-bottle` `#BFE3F0` · `buddy-bottle-highlight` `#E8F6FB` · `buddy-bottle-cap` `#3F9A80` · `buddy-bottle-label` `#5FBF9F` |

## Typography

**Pixel font: Pixelify Sans** (SIL Open Font License 1.1, Google Fonts), chosen by the facilitator at the user's request. Requirement: it covers æ ø å Æ Ø Å (build check: EXPERIENCE.md → Open Items → Build checks). Self-host the webfont so it works offline; fallback Verdana. It is a pixel-style outline font, not a fixed 5×7 bitmap.

Two faces with a hard split:

| Role | Face | Where |
|---|---|---|
| `pixel-hero` (CSS 30 px, 21 px cap) | Pixelify Sans | The one hero label per screen: START ØKT, LOGG SETT, FERDIG, and the Level-up card headline ØKT FULLFØRT! · NIVÅ 5! |
| `pixel-label` (CSS 20 px, 14 px cap) | Pixelify Sans | Short ALL-CAPS tags: BUDDY, XP, NESTE, GARDEROBE · FERDIG, PREMIUM |
| everything else | Verdana 700 (400 for captions and inputs) | Sentences, Buddy speech, **every numeral** (kg, reps, XP, "+15", station and question numbers, "3/6", dates, chart values), mixed-case labels, tab labels |

Rules:

- **Font sizes are CSS font-size.** `capHeight` in the frontmatter is the design target for the two pixel styles only (Pixelify Sans cap height ≈ 0.70 em; verify the metric at build and nudge `fontSize` so caps land on 14 / 21 px). Contrast class per style: Colors → Contrast.
- **Minimum pixel-font size is `pixel-label` (20 px, 14 px cap).** Nothing smaller is ever set in the pixel font; anything that would be smaller (tab labels, calendar headers, units) uses Verdana bold at 12 px minimum. Captions are 13 px.
- **Pixel font only for short ALL-CAPS labels**, about three words at most, and **letters only**: numerals are always Verdana, so Ø and 0 never meet in the pixel font. Never sentences, never mixed case.
- **Æ, Ø and Å are allowed in the pixel font at both sizes** (user decision, overriding the earlier 3×-only proposal P1). Verify at build that Ø and Å read clearly at 14 px cap. If they do not, labels containing Ø or Å move to `pixel-hero` size.
- **Data numbers** are Verdana, tabular figures, decimal comma (62,5 kg). In the XP pop, "+15" is Verdana and "XP" is `pixel-label`.
- **Live text only.** Every label, pixel font included, is live HTML text in the self-hosted webfont, never SVG or bitmap text, so it resizes, reflows and takes text-spacing overrides.
- **Source strings are sentence case** ("Start økt", "Logg sett"); the ALL-CAPS look comes from `text-transform: uppercase`, so screen readers read words, not letters. Screen-reader rules (glyphs, "×"): see EXPERIENCE.md → Accessibility Floor → Live text only.
- **Wrapping.** `pixel-hero` labels may wrap to two lines; below 360 CSS px of content width (or at 200 % zoom) a hero label falls back to `pixel-label` size. No label is ever clipped or truncated.
- Inputs are 16 px so iOS Safari does not zoom in on focus.
- Pixel glyphs render crisp at whole device pixels where the scale allows; no faux bold, no smoothing. Text always follows the user's text size and zoom, even when that breaks the integer grid of the art.

## Layout & Spacing

The **UI pixel is 3 px**. Every outline, bevel, notch and inset is one UI pixel; spacing steps are 3 / 6 / 9 / 12 / 16 / 24 px (`{spacing.1}`–`{spacing.6}`). Screen gutter is `{spacing.gutter-mobile}`; cards stack with `{spacing.card-gap}`.

**Pixel scales.** Rooms, Buddy in the Gym Room, onboarding and sheets: 3× (`{spacing.art-room}`). The Hjem scene: 6× (`{spacing.art-dashboard}`) of the same sprite — it reads as a close-up camera, not a mixed scale. Buddy's sprite is 24 × 32 art px: 72 × 96 px in the room, 144 × 192 px on Hjem. Pixel art only ever scales by whole numbers.

**Hit areas** are at least `{spacing.hit-min}` × `{spacing.hit-min}` including the 3 px outlines (box-shadow outlines are not tappable). Chips are `{spacing.chip-height}` + outlines; stepper buttons `{spacing.hit-min}`; the toggle (`{spacing.toggle-width}` × `{spacing.toggle-height}`) gets padding to reach 44 px. Smaller visuals get invisible hit areas extended to 44 × 44: How-To "?" and Set pips (`{spacing.pip}`; pips share one 44 px-tall row), Mini-map squares (`{spacing.mini-map-square}`), the Emote bubble (hit area pinned at a fixed offset above Buddy, not on the moving sprite), station tags (44 px min height), the Offline indicator, and the "Bytt" link (a standalone 44 px text link). Chips need `{spacing.4}` gaps so outlines never touch.

**Phone** (reference 375 × 812): single column. Hjem is HUD → `{spacing.scene-dashboard-height}` scene → Speech box overlapping the floor → weekly-goal card (Ukemål + 4-Week streak calendar + streak line) → START ØKT with its caption strip → Tab bar. **At 375 × 812, START ØKT is always fully visible without scrolling** (the scene was shortened from 234 to 192 px for this; HUD, card and strip spacing are tight). The caption strip sits directly under it and may touch the fold when the streak line wraps to two lines. Only shorter phones (~667 px) scroll Hjem; the streak calendar always keeps 4 Weeks and is never trimmed. Reference: [`key-hjem.html`](mockups/key-hjem.html).

**Tablet and desktop** use a genuinely wider layout, not a centered phone column. Breakpoints are `{spacing.bp-tablet}` and `{spacing.bp-desktop}`, gutter `{spacing.gutter-wide}`. The room scene grows by integer scale and shows more of the room; cards move beside the scene. From `{spacing.bp-desktop}` the Tab bar becomes a left rail and the Logging sheet docks as a right panel (Components → Tab bar, Logging sheet). Layout per surface is in EXPERIENCE.md → Responsive & Platform.

**Reflow and zoom.** Pixel *art* (rooms, Buddy, sprites, icons) stays on whole-number scales; *text and the boxes around it* follow the user's text size and browser zoom. Rules:

- Every control size in `spacing` is a **min-height**, never a fixed height; boxes grow with their text. Line heights come from the type tokens.
- Every screen works at `{spacing.reflow-min}` CSS px wide (= 1280 px at 400 %) and at 200 % text size with no horizontal page scroll, no clipped text and no lost control. The Gym Room is the one deliberate exception: it is a scene wider than the screen that the camera moves through, never a page that scrolls sideways.
- When the viewport shrinks, art drops to the largest integer scale that fits (Hjem 6× → 4× → 3×; room 3× → 2×), never to a fractional scale.
- The Speech box re-paginates when text grows (more ▼ pages, never clipped). Tab labels wrap to two lines inside a taller bar. `pixel-hero` labels wrap, then fall back to `pixel-label` (Typography → Wrapping).
- **The Logging sheet never hides LOGG SETT** (Components → Logging sheet). When the viewport is shorter than `{spacing.bp-short}` (landscape phone, 200 % zoom), it docks beside the room like the desktop panel.

## Elevation & Depth

No blurred shadows anywhere. Depth is pixel-built:

- **Outline** — 3 px `{colors.outline}` on four sides, corners left open (the notch).
- **Bevel** — 3 px light top-left, 3 px dark bottom-right on buttons, pips, badges and steppers.
- **Drop** — a hard 3 px `{colors.drop}` step under raised boxes and buttons; the Logging sheet throws it upward.
- **Pressed** — the control moves down 3 px, the bevel flips, the drop disappears.
- **Scene layering** — wall → room art and Machine Stations → Buddy (20 % `{colors.buddy-floor-shadow}` under his feet) → Speech box overlapping the floor → cards and sheets → Choice dialog.

## Shapes

Everything is square. `{rounded.none}` everywhere; the only "corner" is the **notch**: the 3 px outline stops one UI pixel short at each corner (`{rounded.notch}`). Calendar cells, pips and swatches are squares. No pills, no circles, no radii, no anti-aliased curves in UI. Curves exist only inside pixel art (Buddy's capsule body, the joystick), drawn as stepped pixels.

## Components

All components are notched 3 px boxes built from the frontmatter tokens.

| Component | Visual spec | States |
|---|---|---|
| **RPG box** | `surface-card` + 3 px `surface-card-inset` + 3 px ink outline, notched; optional hard drop. Base for every card, sheet and dialog. | — |
| **Speech box** | RPG box overlapping the scene floor; `speech` type; BUDDY name tag (`notice-light`, ink `pixel-label`, 7.78:1) at top-left; ▼ bottom-right when more text follows (blinks ≤ 2 Hz for 5 s, then stays static). Min-height only; pages re-flow at larger text. | more ▼ · last page · focus |
| **Choice dialog** | RPG box; question in `body`; options as ≥ 44 px rows, ▶ cursor on the default (first, safe) row. Option order and in-place confirmation: see EXPERIENCE.md → Component Patterns → Choice dialog. | selected ▶ · focus · confirm (in place) |
| **Button primary** | `{spacing.button-primary-height}` min-height, full width, teal with bevels, ink outline, cream `pixel-hero` label with teal label shadow (wraps; `pixel-label` below 360 CSS px). One per screen. Any caption below sits in a **caption strip**: a cream RPG box without drop, ink `caption` (15.07:1), never directly on the wall. | default · pressed · busy (disabled while an action saves) · focus. Never disabled for missing input. |
| **Button secondary** | `{spacing.button-secondary-height}` min-height, cream with white/inset bevels, ink outline, `button` label, optional icon. | default · pressed · disabled · focus |
| **Icon button** | `{spacing.hit-min}` square hit area, 3× pixel icon in `on-bar` (bars) or `ink` (cards). | default · pressed · focus |
| **Text link** | `body`, ink, 2 px underline, trailing ▶ (`aria-hidden`); standalone `{spacing.hit-min}`-tall hit area, never inline inside a caption sentence ("Bytt ▶" sits on its own in the caption strip). | default · focus |
| **Focus ring** | Two-tone, from the control's outline outward: 3 px `focus-ring-halo` gap, 3 px `focus-ring`, 3 px `focus-ring-halo`. Used on cards, the wall and all room art (station tags, Garderobe, Emote bubble), so one tone reaches ≥ 3:1 on every room option (Colors → Room surfaces). Inside bars: a single 3 px `focus-ring-on-bar` at `{spacing.1}` offset. | — |
| **Header bar** | Teal bar, 3 px highlight bottom edge; back icon button, `title` + small sub-line in `on-bar-muted`; min-height, wraps. On Hjem it is the HUD: Level badge + XP bar (empty between Workouts) + "til nivå n" sub-line. In the Gym Room: Workout name, "Øvelse n av N", the Session's XP bar, and the Mini-map on its own row below. | — |
| **Tab bar** | `{spacing.tab-bar-height}` min-height teal bar, four equal tabs: 3× cream outline icon + `tab-label` (wraps to two lines). Active tab: a `{spacing.tab-active-indicator}` mustard `nav-active` bar along the tab's top edge (5.90:1, the non-color cue), mustard label, icon on `nav-active-frame` (decorative). **Desktop rail** (≥ `{spacing.bp-desktop}`): `{spacing.rail-width}` wide, full height on the left, 3 px `bar-edge` right edge; tabs stacked as icon over label, each ≥ 72 px tall; the active indicator moves to the tab's left edge. **Hidden** (no bar, no rail) in Onboarding, Treningsrommet and Finish at every breakpoint. | active · default · focus |
| **XP bar** | `{spacing.xp-bar-height}`, `xp-track` with 3-tone mustard fill, 10 % notches; ink frame on cream, `xp-frame-on-bar` frame on the HUD and room header. Fill rules: see EXPERIENCE.md → Gym Room → XP & Level. | empty · filling · full |
| **Level badge** | `{spacing.level-badge-width}` × `{spacing.level-badge-height}` min mustard box with bevels; "Nivå" in `label-caps`, number in `level`. | — |
| **Weekly-goal pip** | `{spacing.pip}` square per planned session, ink outline; cream when open, mint with bevels + ink ✓ when done. Onboarding step 3 shows a **7-day strip**: seven pips labeled with the day initial, the chosen number filled as a non-interactive preview. | open · done |
| **Streak calendar** | Grid: week label, day headers, result "n/goal". Cells `{spacing.cal-cell-width}` × `{spacing.cal-cell-height}` min: trained (mint + ✓), rest day (cream, solid inset), today (mustard, ink inset, ▶), future (inset + `cal-empty-inset` diagonal hatch, so it never matches a past rest day), rest week (whole row lavender, moon, "Hvile"). Goal weeks get ★. Shows the last 4 weeks. **Streak line** under the grid: "4 uker på rad" in `body` ink, "Beste rekke: n uker" in `caption` `ink-muted`, and "Fremgang ▶". | per cell as listed |
| **Chip** | `{spacing.chip-height}` min, cream, ink outline; selected = `control-selected` fill + pixel ☑. | default · selected · pressed · focus |
| **Segmented** | Joined cream segments, 44 px min, 2-line labels allowed; selected = `control-selected` + ▶ cursor (`aria-hidden`; state from `aria-checked`). Also the **progression-nudge choice** on the Logging sheet: two segments "62,5 kg · ny!" / "Behold 60 kg". | default · selected · focus |
| **Stepper** | Cream well, `{spacing.hit-min}` − / + buttons with bevels, value in `value-lg`, unit in `label-caps`. A suggested new value shows a "ny!" tag: small `new-tag` box, ink `chip` text, 3 px ink outline, at the value's top-right corner. Steppers sit side by side; they stack one per row only when their container (screen or sheet) is narrower than `{spacing.docked-sheet-width}` (360 CSS px), so the 360 px docked sheet keeps kg and reps side by side. | default · pressed · suggested · focus · invalid |
| **Text field** | `{spacing.text-field-height}` min, `field` fill, inset top-left, ink outline, 16 px `input`; visible `body` label above; block caret (blinks ≤ 2 Hz for 5 s, then steady). Error: ink `caption` line under the field with a pixel "!" icon in `notice`; the outline stays ink. | default · focused · error |
| **Toggle** | `{spacing.toggle-width}` × `{spacing.toggle-height}` pixel switch; off: `stepper-button` track, knob left; on: `accent` track, knob right; knob cream with a 3 px ink outline; "På" / "Av" printed beside it in `caption`; label + sub-line left. | off · on · focus |
| **Logging sheet** | Bottom sheet with upward drop; max height = viewport − room header; body scrolls internally; **LOGG SETT is sticky** at the bottom edge and never hidden. Top: exercise in `sheet-title` + How-To "?", meta line ("Sett 2 av 3 · fylt inn fra sist"), Set pips. Optional nudge Segmented. Steppers: kg, reps, Innsats (optional; stepper for the RPE and 1–10 scales, Segmented Lett · Middels · Tung for that scale; empty shows "Ikke valgt"). LOGG SETT primary. Caption strip; in rest it carries "Pust ut litt. Klar når du er." and the optional count-up "Pause 0:45" in `caption`. **Docked variant** (≥ `{spacing.bp-desktop}`, or viewport height < `{spacing.bp-short}`): `{spacing.docked-sheet-width}` (360 px) right panel, full height below the room header, 3 px ink left edge, no drop, same contents (steppers side by side); no Tab bar or rail beside the room; between stations it shows the next station's name and "Gå til apparatet for å logge". | prefilled · nudge · just logged · rest · invalid · docked |
| **Set pip** | `{spacing.pip}` square in a 44 px-tall row, ink outline: done mint + ink ✓, now mustard + ink ▶, to-do cream (empty). State never rides on fill alone. | — |
| **Toast** | Small mint-light RPG box above the sheet: "Sett 1 logget · 60 kg × 8"; visual only (the status message carries the announcement). | — |
| **Machine Station** | Recognizable 3× pixel equipment, one sprite per equipment type (sprite list and one-station-per-equipment rule: see EXPERIENCE.md → Gym Room → Generation and Exercise → sprite). Sprites carry a 1 px ink art outline plus the room rim rule (Colors). Name tag ≥ 44 px tall, cream, ink outline, number badge in Verdana; the tag shows the station's **current or next Exercise** (name + its Workout number; which one: see EXPERIENCE.md → Component Patterns → Machine Station). Badge: done = mint + ✓ (all its Exercises done), next = `notice-light`, later = `stepper-button`. A shared station adds a second tag edge 6 px behind the tag (`shared-edge`, ink outline). The station of the next Exercise also gets the NESTE marker. Tapped target: corner brackets (blink for 5 s, then static). Exercise with no sprite for its equipment yet: a generic "Apparat" sprite (bench + weight plate) with the same tag. Reference: [`key-gym-room.html`](mockups/key-gym-room.html). | later · next · target · active · done · skipped (grayed tag, no ✓) · shared · generic sprite · focus |
| **Next marker** | Small cream box, ink outline, with NESTE `pixel-label` and a ▼ arrow above the station of the next unlogged Exercise; the arrow bobs for 5 s after it moves, then rests. Hidden while Buddy stands at that station. After the last Exercise it sits over the Garderobe. | — |
| **Mini-map** | Its own row under the room header: one `{spacing.mini-map-square}` square **per Exercise** (not per station), in Workout order, ink outline, each centered in a `{spacing.hit-min}` target; done mint + ink ✓, next `notice-light` + ink ▼, later `stepper-button` (empty); cream bracket around the Exercises whose stations are in view. Two squares can point to the same shared station. More Exercises than fit → wraps to a second row. | — |
| **Joystick** | `{spacing.joystick}` (128 px, the 32 art px thumbstick at 4×) pixel thumbstick that floats: drawn centred under the finger holding the floor, only while held; see-through (base 45 %, knob 80 % opacity); 8 notches; cream base, cream knob, ink outline. | held (knob offset) |
| **Walk path** | Square cream footsteps with a 1 px ink outline from Buddy to the target station; target corner brackets cream with ink outline. | — |
| **Emote bubble** | 9 × 10 art px bubble above Buddy, ink outline: "!" `notice` (progression tip), heart `heart` with ink outline on the heart pixels (after a Set; happy greeting on Hjem), ":(" muted ink (sad Mood: a whole Week without a Session with ≥ 1 logged Set). 44 × 44 hit area at a fixed offset above Buddy. Drawn small and soft, never red, never with a cross. | — · focus |
| **Buddy** | Option A Kapsel: capsule body 20 × 28 art px on a 24 × 32 sprite; face high; dot eyes with glint; hair cap + tuft; mint headband; coral shoes; tiny arms and legs; 14 × 8 art px torso for color and clothes; mint water bottle. Eyes carry mood; sad adds the ":(" emote bubble. Same body and name for every gender choice; gender only adjusts hair presets. Rim per the wall-and-floor rule (Colors). | idle · walk · lift · cheer · sip · sit (sad) · blink/glance |
| **Room scene** | Hjørnestua 3/4 room: back wall with window, wall top, wainscot, plank floor, open front. The Gym Room has an entrance door in the back wall at the start end of the room, where Buddy starts each Session, and the Garderobe at the far end, opposite the door. Hjem scene at 6× (`{spacing.scene-dashboard-height}` tall on phones), Gym Room at 3× and wider than the screen. Edge fade + Edge chip where the room continues. On Hjem the scene ends at the floor edge; cards below sit on the Kanelhøst app background. | day · evening · night sky |
| **Garderobe** | Finish exit at the **far end of the room, opposite the entrance door**: an opening in the back wall with a mint rug (`room-rug`) in front and a sign "GARDEROBE · FERDIG" (`pixel-label`, ink on a cream box with ink outline, readable on every wall). Always open; never drawn locked. | default · Buddy walking out · focus |
| **XP pop** | Mustard-light box, ink: "+15" in Verdana `button` + "XP" `pixel-label`; rises in 8 hard steps with hearts (static under reduced motion). | — |
| **Level-up card** | The **one combined Finish + Level-up celebration**. Mustard-light RPG box with bevel; headline "ØKT FULLFØRT!" over "NIVÅ n!" (`pixel-hero`, one hero label on two lines; `pixel-label` when narrow); one twinkling burst (≤ 2 Hz, ≤ 3 flashes/s, 1.2 s, then static); summary line in `body` with the **actual logged Set count, extras included** ("Helkropp A · 6 øvelser · 20 sett · 47 min"); full XP bar; session XP total in `value-lg` matching that count ("+350 XP" = 20 × 15 + 50 bonus; without the two extra Sets, "18 sett" with "+320 XP"); Ukemål line ("Ukemålet er nådd" or "2 av 3 denne uka"). When it is shown: see EXPERIENCE.md → Component Patterns → Level-up card. Reference: [`key-finish.html`](mockups/key-finish.html). | — |
| **Finish questions card** | RPG box: "To raske spørsmål" + Hopp over; each question a segmented control (Lett · Passe · Tung; Lav · Grei · Høy). | — |
| **Progress chart** | Weight: chunky stepped line (one step per week) in `accent-dark`, square markers, dotted grid, first and last values labeled in `ink`; axis labels `ink-muted`. Sessions: outlined bars, dashed goal line, ★ on goal weeks, current week hatched. All text Verdana. **Value tooltip**: small cream RPG box, ink, ink outline, beside the focused or tapped marker/bar; stays until dismissed. **Table view** ("Vis som tabell" text link under each chart): plain rows in the Set row style — Uke · Tyngste sett · Endring, or Uke · Økter · Ukemål nådd (★ + "ja"). | chart · table · tooltip shown |
| **History row** | `field` row with `cal-future-inset` inset, ≥ 44 px: workout name + "Ons 25. nov · 52 min · 6 øvelser" + "+320 XP". | — · focus |
| **How-To button** | `{spacing.pip}` lavender pixel square with ink "?" next to the exercise name; subtle; 44 × 44 hit area. Hidden when no How-To exists (launch set: see EXPERIENCE.md → Gym Room → How-To content). | — · focus |
| **How-To view** | RPG box dialog over a flat `drop` scrim; Exercise name in `sheet-title`; Buddy performing the movement at 6×; form-safety disclaimer in `caption`; "Lukk" secondary button. Not mocked. | — |
| **Step indicator** | `{spacing.step-square}` squares in the onboarding header: done/now mustard, to-do `on-bar-muted`; "Steg 3 av 6" in Verdana. | — |
| **Swatch** | `{spacing.hit-min}` square of the option's colors, ink outline; selected = ▶ cursor + thicker frame; Premium items (patterned walls/floors, furniture) carry the Premium tag; plain colors never do. Not mocked. | default · selected · premium · focus |
| **Premium card** | Mustard-light RPG box with the Premium tag, three rows (AI-bygde økter, klær til Buddy, møbler og mønstre til rommet — sofa, stol, TV), secondary button. Not mocked. | — |
| **Premium tag** | Small `notice-light` box, ink outline, ink "PREMIUM" `pixel-label` (7.78:1); top-right corner of Premium swatches and the Premium card. Not mocked. | — |
| **Split option card** | RPG box: Split name, workouts per week, workout list, Velg button. Not mocked. | default · selected |
| **Exercise row** | Cream row, ≥ 44 px: exercise name, machine/variation, set count; **↑ / ↓ icon buttons always present** ("Flytt opp" / "Flytt ned"), then a **"Fjern"** button (Button secondary, compact, ≥ `{spacing.hit-min}` including outline); an optional drag handle may be added beside them. **Remove confirmation in place:** the row's own content is replaced by the question in `body` ("Fjerne Benkpress fra Helkropp A?") over two ≥ 44 px buttons, [Behold] first (safe, ▶ cursor, `control-selected`) and [Fjern] second (behavior: EXPERIENCE.md → Component Patterns → Exercise row). Last remaining Exercise: the row instead shows the one-line reason in `body` ink with a "!" icon and an "OK" button. In the library list the row has no ↑ / ↓ / Fjern, only "Legg til". Reference: [`key-plan.html`](mockups/key-plan.html). | default · reordering · confirm remove · last-Exercise notice · focus |
| **Thinking indicator** | Buddy with a thought bubble whose three dots appear in 3 hard steps. | — |
| **Offline indicator** | Pixel cloud-with-slash icon in the header bar, in a 44 × 44 icon-button hit area. | — · focus |
| **Edge chip** | Cream RPG chip, ink outline, `chip` text, `{spacing.hit-min}` min-height, pinned to the room edge where the room continues: "3 til ▶" / "◀ 2 til". The same cream box on every wall option. Not mocked. | default · pressed |
| **Menu row** | Cream row, `{spacing.hit-min}` min-height (wraps): ink `body` title, optional `ink-muted` `caption` sub-line, optional trailing value, Toggle or ▶; `divider` line between rows; selected = `control-selected` fill + ▶ + "valgt". Used for the Buddy tab entries (Utseende, Rommet, Innstillinger, Premium), Innstillinger rows (konto, personvern, Innsats-skala) and Picker sheet rows. Not mocked. | default · pressed · selected · focus |
| **Picker sheet** | Logging-sheet frame (bottom sheet with upward drop; docked on desktop): `sheet-title` "Velg økt", close icon button, Menu rows grouped under `label-caps` headings "Fra planen" (next Workout marked "Neste") and "Dine økter". Not mocked. | default · selected · empty group |
| **Exercise library sheet** | Full-height sheet "Legg til øvelse": Text field "Søk" on top, body-part Chips below (wrap), result list of Exercise rows with a "Legg til" button each. An Exercise with several machines or variations replaces the list in place with a "Velg variant" Segmented and "Legg til". Filtered state in [`key-plan.html`](mockups/key-plan.html) screen 02. | default · filtered · no results · variant step |
| **Set row** | `field` row with `cal-future-inset` inset, ≥ 44 px, in Økt-detalj: "Sett 2" `label-caps`, "60 kg · 8 reps" `body`, Innsats in `caption` when logged, trailing ▶. Not mocked. | default · edited ("endret") · focus |

## Do's and Don'ts

| Do | Don't |
|---|---|
| Pixel font for short ALL-CAPS labels at `pixel-label` size (20 px, 14 px cap) or larger, letters only, æøå included | Pixel font below `pixel-label`, for sentences, or for any numeral |
| Verdana for every sentence, value, chart label and tab label | Mix a third typeface |
| Text on cream, white, mustard-light, mint-light or coral-light boxes; on teal `primary` only the cream `pixel-hero` label; on mint `accent` only ink ✓ and badge numbers | Small text on teal `primary`; any text on `notice` coral |
| Live HTML text, sentence-case source + `text-transform` | Images of text; ALL-CAPS typed into source strings |
| 3 px ink outline + icon or word on every meaningful fill | Let mint, lavender or any pastel carry meaning alone |
| Kanelhøst UI chrome everywhere; room options recolor the room only | Recolor bars, buttons or cards with the room |
| Keep Buddy's art colors fixed; add the cream rim when the wall or the floor is dark (also on machines) | Re-palette Buddy or change his body size or shape with Mood |
| Show rest as lavender + moon + "Hvile" | Red, crosses or "failed" for missed days or weeks |
| One primary button per screen | Two competing teal actions |
| Integer pixel scaling for art, crisp edges; text follows zoom; min-heights | Fractional scaling, smoothing, blurred shadows, gradients on UI; fixed heights that clip text |
| All text in cream boxes or strips | Any text directly on the terracotta wall |
| Hit areas ≥ 44 px including outlines | Tappable areas that only cover the inner box |
| Two-tone focus ring on cards and room art | A single dark ring on dark walls or floors |
