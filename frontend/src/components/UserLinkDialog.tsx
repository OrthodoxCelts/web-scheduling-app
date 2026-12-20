"use client";
import { useRef } from "react";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import TextField from "@mui/material/TextField";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import { UserLink, passwordLink } from "@/lib/api";
import { useI18n } from "@/components/I18n";
import { useNotify } from "@/components/Notifier";

/** Shows a one-time link to copy. Closes only with its button, because the link can't be shown again. */
export default function UserLinkDialog({ link, onClose }: { link: UserLink | null; onClose: () => void }) {
  const { t } = useI18n();
  const notify = useNotify();
  const input = useRef<HTMLInputElement>(null);
  if (!link) return null;
  const url = passwordLink(link.token);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      notify(t.users.copied);
    } catch {
      // Browsers only allow it over HTTPS or on localhost.
      input.current?.select();
      notify(t.users.copyManually, "info");
    }
  };

  return (
    <Dialog open fullWidth maxWidth="sm">
      <DialogTitle>{t.users.linkTitle(link.user.name)}</DialogTitle>
      <DialogContent>
        <DialogContentText sx={{ mb: 2 }}>{t.users.linkHelp}</DialogContentText>
        <TextField fullWidth label={t.users.link} value={url} inputRef={input} margin="dense"
          onFocus={(e) => e.target.select()} slotProps={{ htmlInput: { readOnly: true } }} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>{t.users.done}</Button>
        <Button variant="contained" startIcon={<ContentCopyIcon />} onClick={copy}>{t.users.copy}</Button>
      </DialogActions>
    </Dialog>
  );
}
