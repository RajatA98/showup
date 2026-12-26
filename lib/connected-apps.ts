/**
 * Fitness connections shown on Settings.
 * A later connect flow can branch on `id` and `status` without reshaping this list.
 */
export type ConnectionStatus = "available" | "through-apple-health" | "coming-soon";

export type ConnectedAppIcon = "apple" | "health-connect" | "garmin";

export type ConnectedApp = {
  id: string;
  name: string;
  description: string;
  icon: ConnectedAppIcon;
  status: ConnectionStatus;
};

export const CONNECTED_APPS: readonly ConnectedApp[] = [
  {
    id: "apple-health",
    name: "Apple Health",
    description: "Apple Watch workouts via iOS Shortcuts.",
    icon: "apple",
    status: "available",
  },
  {
    id: "health-connect",
    name: "Google Health Connect",
    description: "Workouts from Android phones and watches.",
    icon: "health-connect",
    status: "coming-soon",
  },
  {
    id: "garmin",
    name: "Garmin",
    description: "On iPhone, Garmin Connect copies workouts to Apple Health. Connect that above.",
    icon: "garmin",
    status: "through-apple-health",
  },
];

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  available: "Available",
  "through-apple-health": "Through Apple Health",
  "coming-soon": "Coming soon",
};

export function connectionStatusLabel(status: ConnectionStatus): string {
  return STATUS_LABELS[status];
}
