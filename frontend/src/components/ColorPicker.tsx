"use client";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useI18n } from "@/components/I18n";

export const CALENDAR_COLORS = [
  "#1976d2", "#e91e63", "#4caf50", "#ff9800", "#9c27b0",
  "#00acc1", "#f44336", "#795548", "#3f51b5", "#607d8b",
];

/** The palette color used by the fewest people, so new people stand out on the calendar. */
export const leastUsedColor = (used: string[]) => {
  const count = (c: string) => used.filter((u) => u === c).length;
  return CALENDAR_COLORS.reduce((best, c) => (count(c) < count(best) ? c : best));
};

export default function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  const { t } = useI18n();
  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {t.common.calendarColor}
      </Typography>
      <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
        {CALENDAR_COLORS.map((c) => (
          <Box key={c} component="button" type="button" aria-label={t.common.color(c)} aria-pressed={value === c}
            onClick={() => onChange(c)}
            sx={{
              width: 28, height: 28, p: 0, border: 0, borderRadius: "50%", bgcolor: c, cursor: "pointer",
              outline: value === c ? "3px solid" : "none",
              outlineColor: "text.primary", outlineOffset: 2,
            }} />
        ))}
      </Stack>
    </Box>
  );
}
