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
import TextField from "@mui/material/TextField";
import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Chip from "@mui/material/Chip";
import Avatar from "@mui/material/Avatar";
import LinearProgress from "@mui/material/LinearProgress";
import AddIcon from "@mui/icons-material/PersonAdd";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import SearchIcon from "@mui/icons-material/Search";
import { Client, api } from "@/lib/api";
import ClientDialog from "@/components/ClientDialog";
import PhoneDetails, { hideOnPhone } from "@/components/PhoneDetails";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useNotify } from "@/components/Notifier";

export default function ClientsPage() {
  const notify = useNotify();
  const [clients, setClients] = useState<Client[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Client | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Client | null>(null);

  const load = useCallback(async (q: string) => {
    setLoading(true);
    try {
      setClients(await api.clients.list(q));
    } catch {
      notify("Could not load clients", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    const t = setTimeout(() => load(query), 250);
    return () => clearTimeout(t);
  }, [query, load]);

  const remove = async () => {
    if (!toDelete) return;
    try {
      await api.clients.remove(toDelete.id);
      notify(`${toDelete.fullName} deleted`);
      load(query);
    } catch {
      notify("Delete failed", "error");
    } finally {
      setToDelete(null);
    }
  };

  return (
    <Stack spacing={2} sx={{ maxWidth: 1100, mx: "auto" }}>
      <Stack direction="row" sx={{ alignItems: "center", gap: 2, flexWrap: "wrap" }}>
        <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>Clients</Typography>
        <TextField size="small" placeholder="Search name, email, phone" value={query}
          onChange={(e) => setQuery(e.target.value)}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }} />
        <Button variant="contained" startIcon={<AddIcon />} disabled={loading}
          onClick={() => { setEditing(null); setDialogOpen(true); }}>
          Add client
        </Button>
      </Stack>

      <Paper variant="outlined">
        {loading && <LinearProgress />}
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell sx={hideOnPhone}>Email</TableCell>
                <TableCell sx={hideOnPhone}>Phone</TableCell>
                <TableCell sx={hideOnPhone}>Notes</TableCell>
                <TableCell sx={hideOnPhone}>Status</TableCell>
                <TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {clients.map((c) => (
                <TableRow key={c.id} hover>
                  <TableCell>
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                      <Avatar sx={{ bgcolor: c.color, width: 32, height: 32, fontSize: 14 }}>
                        {c.firstName[0]}{c.lastName[0]}
                      </Avatar>
                      <div>
                        {c.fullName}
                        <PhoneDetails lines={[!c.active && "Inactive", c.email]} phone={c.phone} />
                      </div>
                    </Stack>
                  </TableCell>
                  <TableCell sx={hideOnPhone}>{c.email ?? "—"}</TableCell>
                  <TableCell sx={hideOnPhone}>{c.phone ?? "—"}</TableCell>
                  <TableCell sx={{ ...hideOnPhone, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {c.notes ?? ""}
                  </TableCell>
                  <TableCell sx={hideOnPhone}>
                    <Chip size="small" label={c.active ? "Active" : "Inactive"}
                      color={c.active ? "success" : "default"} variant="outlined" />
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                    <Tooltip title="Edit">
                      <IconButton onClick={() => { setEditing(c); setDialogOpen(true); }}><EditIcon /></IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton onClick={() => setToDelete(c)}><DeleteIcon /></IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
              {!loading && clients.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6, color: "text.secondary" }}>
                    No clients yet. Add your first client to start scheduling.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <ClientDialog usedColors={clients.map((c) => c.color)} open={dialogOpen} client={editing} onClose={() => setDialogOpen(false)}
        onSaved={(c) => {
          setDialogOpen(false);
          notify(`${c.fullName} saved`);
          load(query);
        }} />
      <ConfirmDialog open={!!toDelete} danger title="Delete client?" confirmLabel="Delete"
        message={`${toDelete?.fullName} and their own appointments will be permanently deleted. They will be removed from appointments shared with other people.`}
        onConfirm={remove} onCancel={() => setToDelete(null)} />
    </Stack>
  );
}
