import useMediaQuery from "@mui/material/useMediaQuery";
import type { Theme } from "@mui/material/styles";

/** True on phone-sized screens. */
export const usePhone = () => useMediaQuery((theme: Theme) => theme.breakpoints.down("sm"));
