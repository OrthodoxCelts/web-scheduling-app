"use client";
import { useCallback, useEffect, useState } from "react";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableHead from "@mui/material/TableHead";
import TableBody from "@mui/material/TableBody";
import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Chip from "@mui/material/Chip";
import LinearProgress from "@mui/material/LinearProgress";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { ApiError, TrainingType, api } from "@/lib/api";
import TrainingTypeDialog from "@/components/TrainingTypeDialog";
import PhoneDetails, { hideOnPhone } from "@/components/PhoneDetails";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useI18n } from "@/components/I18n";
import { useNotify } from "@/components/Notifier";

export default function TrainingTypesPage() {
  const { t } = useI18n();
  const notify = useNotify();
  const [types, setTypes] = useState<TrainingType[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<TrainingType | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toDelete, setToDelete] = useState<TrainingType | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setTypes(await api.trainingTypes.list());
    } catch {
      notify(t.errors.loadTrainingTypes, "error");
    } finally {
      setLoading(false);
    }
  }, [notify, t]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async () => {
    if (!toDelete) return;
    try {
      await api.trainingTypes.remove(toDelete.id);
      notify(t.common.deleted(toDelete.name));
      load();
    } catch (e) {
      notify(e instanceof ApiError ? e.message : t.errors.delete, "error");
    } finally {
      setToDelete(null);
    }
  };

  return (
    <Stack spacing={2} sx={{ maxWidth: 1100, mx: "auto" }}>
      <Stack direction="row" sx={{ alignItems: "center", gap: 2, flexWrap: "wrap" }}>
        <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>{t.trainingTypes.title}</Typography>
        <Button variant="contained" startIcon={<AddIcon />}
          onClick={() => { setEditing(null); setDialogOpen(true); }}>
          {t.trainingTypes.add}
        </Button>
      </Stack>

      <Paper variant="outlined">
        {loading && <LinearProgress />}
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t.trainingTypes.name}</TableCell>
                <TableCell sx={hideOnPhone}>{t.common.description}</TableCell>
                <TableCell sx={hideOnPhone}>{t.common.status}</TableCell>
                <TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {types.map((type) => (
                <TableRow key={type.id} hover>
                  <TableCell>
                    {type.name}
                    <PhoneDetails lines={[!type.active && t.common.inactive, type.description]} />
                  </TableCell>
                  <TableCell sx={{ ...hideOnPhone, whiteSpace: "pre-line" }}>{type.description ?? "—"}</TableCell>
                  <TableCell sx={hideOnPhone}>
                    <Chip size="small" label={type.active ? t.common.active : t.common.inactive}
                      color={type.active ? "success" : "default"} variant="outlined" />
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                    <Tooltip title={t.common.edit}>
                      <IconButton onClick={() => { setEditing(type); setDialogOpen(true); }}><EditIcon /></IconButton>
                    </Tooltip>
                    <Tooltip title={t.common.delete}>
                      <IconButton onClick={() => setToDelete(type)}><DeleteIcon /></IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && types.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 6, color: "text.secondary" }}>
                    {t.trainingTypes.empty}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <TrainingTypeDialog open={dialogOpen} trainingType={editing} onClose={() => setDialogOpen(false)}
        onSaved={(type) => {
          setDialogOpen(false);
          notify(t.common.saved(type.name));
          load();
        }} />
      <ConfirmDialog open={!!toDelete} danger title={t.trainingTypes.deleteTitle} confirmLabel={t.common.delete}
        message={t.common.willBeDeleted(toDelete?.name ?? "")}
        onConfirm={remove} onCancel={() => setToDelete(null)} />
    </Stack>
  );
}
