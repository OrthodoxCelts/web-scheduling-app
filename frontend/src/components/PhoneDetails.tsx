import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";

/** For table columns that don't fit on a phone; PhoneDetails shows their content under the name instead. */
export const hideOnPhone = { display: { xs: "none", sm: "table-cell" } };

interface Props {
  lines: (string | null | false)[];
  phone?: string | null;
}

export default function PhoneDetails({ lines, phone }: Props) {
  return (
    <Box sx={{ display: { sm: "none" }, overflowWrap: "anywhere" }}>
      {lines.filter(Boolean).map((line, i) => (
        <Typography key={i} variant="caption" color="text.secondary" sx={{ display: "block" }}>{line}</Typography>
      ))}
      {phone && <Link href={`tel:${phone.replace(/[^\d+]/g, "")}`} variant="body2">{phone}</Link>}
    </Box>
  );
}
