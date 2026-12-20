"use client";
import { useState } from "react";
import Link from "next/link";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Typography from "@mui/material/Typography";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import LogoutIcon from "@mui/icons-material/Logout";
import ManageAccountsIcon from "@mui/icons-material/ManageAccounts";
import { ApiError, User, api } from "@/lib/api";
import { useAuth } from "@/components/Auth";
import { useI18n } from "@/components/I18n";
import { useNotify } from "@/components/Notifier";

export default function AccountMenu({ user }: { user: User }) {
  const { t } = useI18n();
  const { setUser } = useAuth();
  const notify = useNotify();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = () => setAnchor(null);

  const logout = async () => {
    close();
    try {
      await api.auth.logout();
      setUser(null);
    } catch (e) {
      notify(e instanceof ApiError ? e.message : t.auth.logoutFailed, "error");
    }
  };

  return (
    <>
      <IconButton color="inherit" aria-label={t.auth.account} title={user.name} aria-haspopup="menu" sx={{ ml: 0.5 }}
        onClick={(e) => setAnchor(e.currentTarget)}>
        <AccountCircleIcon />
      </IconButton>
      <Menu anchorEl={anchor} open={!!anchor} onClose={close}>
        <Box component="li" role="presentation" sx={{ px: 2, py: 1, overflowWrap: "anywhere" }}>
          <Typography sx={{ fontWeight: 600 }}>{user.name}</Typography>
          <Typography variant="body2" color="text.secondary">{user.email}</Typography>
        </Box>
        <Divider component="li" />
        {user.role === "ADMIN" && (
          <MenuItem component={Link} href="/users" onClick={close}>
            <ListItemIcon><ManageAccountsIcon /></ListItemIcon>
            {t.users.title}
          </MenuItem>
        )}
        <MenuItem onClick={logout}>
          <ListItemIcon><LogoutIcon /></ListItemIcon>
          {t.auth.logout}
        </MenuItem>
      </Menu>
    </>
  );
}
