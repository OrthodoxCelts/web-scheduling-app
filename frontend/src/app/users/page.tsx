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
import KeyIcon from "@mui/icons-material/Key";
import { ApiError, User, UserLink, api } from "@/lib/api";
import { useAuth } from "@/components/Auth";
import UserDialog from "@/components/UserDialog";
import UserLinkDialog from "@/components/UserLinkDialog";
import PhoneDetails, { hideOnPhone } from "@/components/PhoneDetails";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useI18n } from "@/components/I18n";
import { useNotify } from "@/components/Notifier";

/** Only for administrators. The server refuses the requests of anyone else. */
export default function UsersPage() {
  const { t } = useI18n();
  const { user: me, setUser: setMe } = useAuth();
  const notify = useNotify();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<User | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [toDelete, setToDelete] = useState<User | null>(null);
  const [toLink, setToLink] = useState<User | null>(null);
  const [link, setLink] = useState<UserLink | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await api.users.list());
    } catch (e) {
      notify(e instanceof ApiError && e.status === 403 ? e.message : t.errors.loadUsers, "error");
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
      await api.users.remove(toDelete.id);
      notify(t.common.deleted(toDelete.name));
      load();
    } catch (e) {
      notify(e instanceof ApiError ? e.message : t.errors.delete, "error");
    } finally {
      setToDelete(null);
    }
  };

  const createLink = async () => {
    if (!toLink) return;
    try {
      setLink(await api.users.createLink(toLink.id));
    } catch (e) {
      notify(e instanceof ApiError ? e.message : t.users.createLinkFailed, "error");
    } finally {
      setToLink(null);
    }
  };

  const status = (u: User) => (!u.active ? t.common.inactive : u.pending ? t.users.pending : t.common.active);

  return (
    <Stack spacing={2} sx={{ maxWidth: 1100, mx: "auto" }}>
      <Stack direction="row" sx={{ alignItems: "center", gap: 2, flexWrap: "wrap" }}>
        <Typography variant="h5" sx={{ fontWeight: 600, flexGrow: 1 }}>{t.users.title}</Typography>
        <Button variant="contained" startIcon={<AddIcon />}
          onClick={() => { setEditing(null); setDialogOpen(true); }}>
          {t.users.add}
        </Button>
      </Stack>

      <Paper variant="outlined">
        {loading && <LinearProgress />}
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>{t.common.name}</TableCell>
                <TableCell sx={hideOnPhone}>{t.common.email}</TableCell>
                <TableCell sx={hideOnPhone}>{t.users.role}</TableCell>
                <TableCell sx={hideOnPhone}>{t.common.status}</TableCell>
                <TableCell align="right" />
              </TableRow>
            </TableHead>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id} hover>
                  <TableCell>
                    {u.name}{u.id === me?.id && ` (${t.users.you})`}
                    <PhoneDetails lines={[u.email, t.users.roles[u.role], (!u.active || u.pending) && status(u)]} />
                  </TableCell>
                  <TableCell sx={hideOnPhone}>{u.email}</TableCell>
                  <TableCell sx={hideOnPhone}>{t.users.roles[u.role]}</TableCell>
                  <TableCell sx={hideOnPhone}>
                    <Chip size="small" label={status(u)} variant="outlined"
                      color={!u.active ? "default" : u.pending ? "warning" : "success"} />
                  </TableCell>
                  <TableCell align="right" sx={{ whiteSpace: "nowrap" }}>
                    {u.active && (
                      <Tooltip title={t.users.createLink}>
                        <IconButton onClick={() => setToLink(u)}><KeyIcon /></IconButton>
                      </Tooltip>
                    )}
                    <Tooltip title={t.common.edit}>
                      <IconButton onClick={() => { setEditing(u); setDialogOpen(true); }}><EditIcon /></IconButton>
                    </Tooltip>
                    {u.id !== me?.id && (
                      <Tooltip title={t.common.delete}>
                        <IconButton onClick={() => setToDelete(u)}><DeleteIcon /></IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <UserDialog open={dialogOpen} user={editing} self={!!editing && editing.id === me?.id}
        onClose={() => setDialogOpen(false)}
        onSaved={(u, token) => {
          setDialogOpen(false);
          if (u.id === me?.id) setMe(u);
          if (token) setLink({ user: u, token });
          else notify(t.common.saved(u.name));
          load();
        }} />
      <UserLinkDialog link={link} onClose={() => setLink(null)} />
      <ConfirmDialog open={!!toLink} title={t.users.createLinkTitle} confirmLabel={t.users.create}
        message={t.users.createLinkMessage(toLink?.name ?? "")}
        onConfirm={createLink} onCancel={() => setToLink(null)} />
      <ConfirmDialog open={!!toDelete} danger title={t.users.deleteTitle} confirmLabel={t.common.delete}
        message={t.common.willBeDeleted(toDelete?.name ?? "")}
        onConfirm={remove} onCancel={() => setToDelete(null)} />
    </Stack>
  );
}
