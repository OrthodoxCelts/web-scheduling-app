"use client";
import Box from "@mui/material/Box";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { LANGUAGES, LOCALE, Language } from "@/lib/i18n";
import { useI18n } from "@/components/I18n";

// Drawn here because Windows shows flag emoji as letters.
const FLAGS: Record<Language, React.ReactNode> = {
  sr: (
    <>
      <path fill="#c6363c" d="M0 0h60v13.4H0z" />
      <path fill="#0c4076" d="M0 13.3h60v13.4H0z" />
      <path fill="#fff" d="M0 26.6h60V40H0z" />
      {/* Simplified coat of arms: crown, shield, cross. */}
      <path fill="#edb92e" d="M15 11.5 14 6l3.5 2.5L21 4.5l3.5 4L28 6l-1 5.5z" />
      <path fill="#c6363c" stroke="#fff" strokeWidth="1.5" d="M13.5 12.5h15V23c0 5-3.5 8-7.5 9.5-4-1.5-7.5-4.5-7.5-9.5z" />
      <path fill="#fff" d="M19.5 15h3v5H27v3h-4.5v6h-3v-6H15v-3h4.5z" />
    </>
  ),
  en: (
    <>
      <path fill="#012169" d="M0 0h60v40H0z" />
      <path stroke="#fff" strokeWidth="8" d="m0 0 60 40M60 0 0 40" />
      <path stroke="#c8102e" strokeWidth="3" d="m0 0 60 40M60 0 0 40" />
      <path stroke="#fff" strokeWidth="13" d="M30 0v40M0 20h60" />
      <path stroke="#c8102e" strokeWidth="8" d="M30 0v40M0 20h60" />
    </>
  ),
};

/** Each language is named in itself, so it can be found from the other one. */
const NAMES: Record<Language, string> = { sr: "Srpski", en: "English" };

export default function LanguageSwitch() {
  const { language, t, setLanguage } = useI18n();
  return (
    <ToggleButtonGroup exclusive size="small" value={language} aria-label={t.language} sx={{ ml: 1.5, flexShrink: 0 }}
      onChange={(_, l: Language | null) => l && setLanguage(l)}>
      {LANGUAGES.map((l) => (
        <ToggleButton key={l} value={l} aria-label={NAMES[l]} title={NAMES[l]} lang={LOCALE[l]} sx={{
          px: 1, py: 0.75, borderColor: "rgba(255,255,255,0.4)",
          "& svg": { opacity: 0.55 },
          "&:hover svg, &.Mui-selected svg": { opacity: 1 },
          "&.Mui-selected, &.Mui-selected:hover": { bgcolor: "rgba(255,255,255,0.28)" },
        }}>
          <Box component="svg" viewBox="0 0 60 40" aria-hidden sx={{ width: 24, height: 16, borderRadius: "2px", display: "block" }}>
            {FLAGS[l]}
          </Box>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
