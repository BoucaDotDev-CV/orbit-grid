export const cssReference = {
  grid: {
    description: "Sets explicit tracks or configures automatic placement and implicit tracks in one declaration.",
    example: "grid: auto-flow 40px / repeat(3, 1fr);",
  },
  "grid-area": {
    description: "Places an item in a named area or sets its four edges. The line order is row start, column start, row end, column end.",
    example: "grid-area: 1 / 2 / 3 / 4;",
  },
  "grid-column": {
    description: "Sets an item’s starting and ending column lines. A slash separates the two values.",
    example: "grid-column: 2 / 4;",
  },
  "grid-column-start": {
    description: "Sets the column line where an item begins. Line 1 is the left edge in a left-to-right grid.",
    example: "grid-column-start: 3;",
  },
  "grid-column-end": {
    description: "Sets the column line where an item ends. The item stops at that line, so it leaves the next column free.",
    example: "grid-column-end: 4;",
  },
  "grid-row": {
    description: "Sets an item’s starting and ending row lines. The first value is the top edge in this game.",
    example: "grid-row: 2 / 4;",
  },
  "grid-row-start": {
    description: "Sets the row line where an item begins. In this game, row line 1 is at the top.",
    example: "grid-row-start: 3;",
  },
  "grid-row-end": {
    description: "Sets the row line where an item stops. It covers the rows up to that line.",
    example: "grid-row-end: 4;",
  },
  "grid-template": {
    description: "Defines the explicit grid. In the track-list form, put the rows before the slash and the columns after it.",
    example: "grid-template: 80px 1fr / 1fr 2fr;",
  },
  "grid-template-columns": {
    description: "Defines the widths of the explicit columns. Each size creates a track between two column lines.",
    example: "grid-template-columns: 90px 1fr 2fr;",
  },
  "grid-template-rows": {
    description: "Defines the heights of the explicit rows. List them from top to bottom in this game.",
    example: "grid-template-rows: 80px 1fr;",
  },
  "grid-template-areas": {
    description: "Gives regions names. Each quoted string is a row, repeated names form a rectangle, and a dot leaves a cell unnamed.",
    example: 'grid-template-areas: "lab lab" "bay .";',
  },
  "grid-auto-columns": {
    description: "Sizes columns Grid creates outside the explicit template. A list repeats for successive new columns.",
    example: "grid-auto-columns: 60px 90px;",
  },
  "grid-auto-rows": {
    description: "Sizes rows Grid creates outside the explicit template. A list repeats for successive new rows.",
    example: "grid-auto-rows: 48px 80px;",
  },
  "grid-auto-flow": {
    description: "Controls where automatically placed items go. Use row to fill across first, or column to fill down first.",
    example: "grid-auto-flow: column;",
  },
  gap: {
    description: "Adds space between tracks. A single value sets both axes. With two values, the row gap comes first.",
    example: "gap: 8px 16px;",
  },
  "row-gap": {
    description: "Sets the vertical space between neighboring rows.",
    example: "row-gap: 8px;",
  },
  "column-gap": {
    description: "Sets the horizontal space between neighboring columns.",
    example: "column-gap: 16px;",
  },
  order: {
    description: "Changes the order used for automatic placement. Smaller values are placed first. The default is 0.",
    example: "order: -2;",
  },
  span: {
    description: "Counts how many tracks an item covers from its other edge. Here the item starts at line 2 and covers two columns.",
    example: "grid-column: 2 / span 2;",
  },
  fr: {
    description: "Represents a share of the available space. Here the second column gets twice the share of the first.",
    example: "grid-template-columns: 1fr 2fr;",
  },
  repeat: {
    description: "Repeats a track or a group of tracks. The first argument gives the count or an automatic repeat mode.",
    example: "grid-template-columns: repeat(4, 1fr);",
  },
  minmax: {
    description: "Gives a track a minimum and a maximum size. A flexible maximum lets it grow with available space.",
    example: "grid-template-columns: minmax(100px, 1fr) 1fr;",
  },
  "auto-fit": {
    description: "Creates as many repeated tracks as fit, then collapses unused tracks so occupied tracks can take up the space.",
    example: "grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));",
  },
  "auto-fill": {
    description: "Creates as many repeated tracks as fit and keeps empty tracks available for more items.",
    example: "grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));",
  },
  dense: {
    description: "Lets later items fill earlier gaps when they fit. This can change the visual order of items.",
    example: "grid-auto-flow: row dense;",
  },
} as const;

export type CssTerm = keyof typeof cssReference;
