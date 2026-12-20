"use client";
import { useState } from "react";
import TextField, { TextFieldProps } from "@mui/material/TextField";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import { useI18n } from "@/components/I18n";

export default function PasswordField(props: Omit<TextFieldProps, "type" | "slotProps">) {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  return (
    <TextField {...props} required type={visible ? "text" : "password"}
      slotProps={{
        htmlInput: { maxLength: 200 },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton edge="end" aria-label={t.auth.showPassword} aria-pressed={visible}
                onClick={() => setVisible((v) => !v)}>
                {visible ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }} />
  );
}
