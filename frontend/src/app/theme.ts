"use client";
import { createTheme, type ThemeOptions } from "@mui/material/styles";
import { enUS, srRS } from "@mui/material/locale";
import type { Language } from "@/lib/i18n";

const options: ThemeOptions = {
  cssVariables: true,
  palette: {
    mode: "light",
    primary: { main: "#1565c0" },
    secondary: { main: "#ef6c00" },
    background: { default: "#f5f7fa" },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: 'Roboto, "Helvetica Neue", Arial, sans-serif',
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true } },
  },
};

/** One per language: MUI takes its own texts, such as "No options", from the theme. */
export const themes: Record<Language, ReturnType<typeof createTheme>> = {
  sr: createTheme(options, srRS),
  en: createTheme(options, enUS),
};
