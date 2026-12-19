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
import AddIcon from "@mui/icons-material/PersonAdd";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import { ApiError, Doctor, api } from "@/lib/api";
import DoctorDialog from "@/components/DoctorDialog";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useNotify } from "@/components/Notifier";

export default function DoctorsPage() {
  const notify = useNotify();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Doctor | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDoctors(await api.doctors.list());
    } catch {
      notify("Could not load doctors", "error");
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
      await api.doctors.remove(toDelete.id);
      notify(`${toDelete.fullName} deleted`);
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
        <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>Doctors</Typography>
        <Button variant="contained" startIcon={<AddIcon />}
          onClick={() => { setEditing(null); setDialogOpen(true); }}>
          Add doctor
        </Button>
      </Stack>

      <Paper variant="outlined">
        {loading && <LinearProgress />}
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Specialty</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {doctors.map((d) => (
                <TableRow key={d.id} hover>
                  <TableCell>{d.fullName}</TableCell>
                  <TableCell>{d.specialty ?? "—"}</TableCell>
                  <TableCell>{d.external ? "External" : "In-house"}</TableCell>
                  <TableCell>{d.email ?? "—"}</TableCell>
                  <TableCell>{d.phone ?? "—"}</TableCell>
                  <TableCell>
                    <Chip size="small" label={d.active ? "Active" : "Inactive"}
                      color={d.active ? "success" : "default"} variant="outlined" />
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                    <Tooltip title="Edit">
                      <IconButton onClick={() => { setEditing(d); setDialogOpen(true); }}><EditIcon /></IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton onClick={() => setToDelete(d)}><DeleteIcon /></IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && doctors.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6, color: "text.secondary" }}>
                    No doctors yet. Add in-house and external doctors to schedule doctor's appointments.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <DoctorDialog open={dialogOpen} doctor={editing} onClose={() => setDialogOpen(false)}
        onSaved={(d) => {
          setDialogOpen(false);
          notify(`${d.fullName} saved`);
          load();
        }} />
      <ConfirmDialog open={!!toDelete} danger title="Delete doctor?" confirmLabel="Delete"
        message={`${toDelete?.fullName} will be permanently deleted.`}
        onConfirm={remove} onCancel={() => setToDelete(null)} />
    </Stack>
  );
}
