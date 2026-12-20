"use client";
import Dialog from "@mui/material/Dialog";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogActions from "@mui/material/DialogActions";
import Button from "@mui/material/Button";
import { useI18n } from "@/components/I18n";

interface Props {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmDialog(p: Props) {
  const { t } = useI18n();
  return (
    <Dialog open={p.open} onClose={p.onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>{p.title}</DialogTitle>
      <DialogContent>
        <DialogContentText>{p.message}</DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button onClick={p.onCancel}>{t.common.cancel}</Button>
        <Button variant="contained" color={p.danger ? "error" : "primary"} onClick={p.onConfirm}>
          {p.confirmLabel ?? t.common.confirm}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
