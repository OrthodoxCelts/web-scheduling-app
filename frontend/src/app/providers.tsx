"use client";
import "dayjs/locale/sr";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { themes } from "./theme";
import { I18nProvider, useI18n } from "@/components/I18n";
import { NotifierProvider } from "@/components/Notifier";
import type { Language } from "@/lib/i18n";
import { pickersSr } from "@/lib/pickersSr";

export default function Providers({ language, children }: { language: Language; children: React.ReactNode }) {
  return (
    <I18nProvider initial={language}>
      <LocalizedProviders>{children}</LocalizedProviders>
    </I18nProvider>
  );
}

function LocalizedProviders({ children }: { children: React.ReactNode }) {
  const { language } = useI18n();
  return (
    <ThemeProvider theme={themes[language]}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={language}
        localeText={language === "sr" ? pickersSr : undefined}>
        <NotifierProvider>{children}</NotifierProvider>
      </LocalizationProvider>
    </ThemeProvider>
  );
}
