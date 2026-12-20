"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import MenuIcon from "@mui/icons-material/Menu";
import FitnessCenterIcon from "@mui/icons-material/FitnessCenter";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import MedicalServicesIcon from "@mui/icons-material/MedicalServices";
import CategoryIcon from "@mui/icons-material/Category";
import PeopleIcon from "@mui/icons-material/People";

const links = [
  { href: "/", label: "Calendar", icon: <CalendarMonthIcon /> },
  { href: "/clients", label: "Clients", icon: <PeopleIcon /> },
  { href: "/doctors", label: "Doctors & trainers", icon: <MedicalServicesIcon /> },
  { href: "/training-types", label: "Training types", icon: <CategoryIcon /> },
];

export default function NavBar() {
  const pathname = usePathname();
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  return (
    <AppBar position="sticky" elevation={0}>
      <Toolbar>
        <FitnessCenterIcon sx={{ mr: 1 }} />
        <Typography variant="h6" noWrap sx={{ fontWeight: 600 }}>
          Web scheduling app
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        {links.map((l) => (
          <Button
            key={l.href}
            component={Link}
            href={l.href}
            color="inherit"
            startIcon={l.icon}
            sx={{
              display: { xs: "none", md: "inline-flex" },
              ml: 1,
              bgcolor: pathname === l.href ? "rgba(255,255,255,0.16)" : undefined,
            }}
          >
            {l.label}
          </Button>
        ))}
        <IconButton color="inherit" edge="end" aria-label="Menu" aria-haspopup="menu" sx={{ display: { md: "none" } }}
          onClick={(e) => setMenuAnchor(e.currentTarget)}>
          <MenuIcon />
        </IconButton>
        <Menu anchorEl={menuAnchor} open={!!menuAnchor} onClose={() => setMenuAnchor(null)}>
          {links.map((l) => (
            <MenuItem key={l.href} component={Link} href={l.href} selected={pathname === l.href}
              onClick={() => setMenuAnchor(null)}>
              <ListItemIcon>{l.icon}</ListItemIcon>
              {l.label}
            </MenuItem>
          ))}
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
