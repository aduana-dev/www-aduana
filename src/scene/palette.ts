// Catppuccin, the two flavours aduana's UI uses: Mocha (dark) and Latte (light).
// Blue is kept for aduana's own machinery. The pastels are the customer's apps.
export const mocha = {
  crust: "#11111b",
  mantle: "#181825",
  base: "#1e1e2e",
  surface0: "#313244",
  surface1: "#45475a",
  surface2: "#585b70",
  overlay0: "#6c7086",
  text: "#cdd6f4",
  blue: "#89b4fa",
  sapphire: "#74c7ec",
  lavender: "#b4befe",
  green: "#a6e3a1",
  yellow: "#f9e2af",
  peach: "#fab387",
  red: "#f38ba8",
  mauve: "#cba6f7",
  pink: "#f5c2e7",
  teal: "#94e2d5",
  rosewater: "#f5e0dc",
} as const

export const latte = {
  crust: "#dce0e8",
  mantle: "#e6e9ef",
  base: "#eff1f5",
  surface0: "#ccd0da",
  surface1: "#bcc0cc",
  surface2: "#acb0be",
  overlay0: "#9ca0b0",
  text: "#4c4f69",
  blue: "#1e66f5",
} as const

export const cargo = [mocha.peach, mocha.green, mocha.pink, mocha.yellow, mocha.teal, mocha.mauve, mocha.rosewater]
