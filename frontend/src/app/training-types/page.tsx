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
import { useNotify } from "@/components/Notifier";

export default function TrainingTypesPage() {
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
      notify("Could not load training types", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async () => {
    if (!toDelete) return;
    try {
      await api.trainingTypes.remove(toDelete.id);
      notify(`${toDelete.name} deleted`);
      load();
    } catch (e) {
      notify(e instanceof ApiError ? e.message : "Delete failed", "error");
    } finally {
      setToDelete(null);
    }
  };

  return (
    <Stack spacing={2} sx={{ maxWidth: 1100, mx: "auto" }}>
      <Stack direction="row" sx={{ alignItems: "center", gap: 2, flexWrap: "wrap" }}>
        <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>Training types</Typography>
        <Button variant="contained" startIcon={<AddIcon />}
          onClick={() => { setEditing(null); setDialogOpen(true); }}>
          Add training type
        </Button>
      </Stack>

      <Paper variant="outlined">
        {loading && <LinearProgress />}
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell sx={hideOnPhone}>Description</TableCell>
                <TableCell sx={hideOnPhone}>Status</TableCell>
                <TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {types.map((t) => (
                <TableRow key={t.id} hover>
                  <TableCell>
                    {t.name}
                    <PhoneDetails lines={[!t.active && "Inactive", t.description]} />
                  </TableCell>
                  <TableCell sx={{ ...hideOnPhone, whiteSpace: "pre-line" }}>{t.description ?? "—"}</TableCell>
                  <TableCell sx={hideOnPhone}>
                    <Chip size="small" label={t.active ? "Active" : "Inactive"}
                      color={t.active ? "success" : "default"} variant="outlined" />
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                    <Tooltip title="Edit">
                      <IconButton onClick={() => { setEditing(t); setDialogOpen(true); }}><EditIcon /></IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton onClick={() => setToDelete(t)}><DeleteIcon /></IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && types.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} align="center" sx={{ py: 6, color: "text.secondary" }}>
                    No training types yet. Add one to schedule trainings.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <TrainingTypeDialog open={dialogOpen} trainingType={editing} onClose={() => setDialogOpen(false)}
        onSaved={(t) => {
          setDialogOpen(false);
          notify(`${t.name} saved`);
          load();
        }} />
      <ConfirmDialog open={!!toDelete} danger title="Delete training type?" confirmLabel="Delete"
        message={`${toDelete?.name} will be permanently deleted.`}
        onConfirm={remove} onCancel={() => setToDelete(null)} />
    </Stack>
  );
}
