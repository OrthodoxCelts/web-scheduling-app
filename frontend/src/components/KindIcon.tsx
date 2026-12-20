import AccessibilityNewIcon from "@mui/icons-material/AccessibilityNew";
import FitnessCenterIcon from "@mui/icons-material/FitnessCenter";
import MedicalServicesIcon from "@mui/icons-material/MedicalServices";
import type { SvgIconProps } from "@mui/material/SvgIcon";
import type { AppointmentKind } from "@/lib/api";

const ICONS = {
  THERAPY: AccessibilityNewIcon,
  TRAINING: FitnessCenterIcon,
  DOCTOR_VISIT: MedicalServicesIcon,
};

/** The icon that stands for a kind of appointment, on the calendar and in its filter. */
export default function KindIcon({ kind, ...props }: { kind: AppointmentKind } & SvgIconProps) {
  const Icon = ICONS[kind];
  return <Icon {...props} />;
}
