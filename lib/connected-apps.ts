/**
 * Fitness connections shown on Settings.
 * A later connect flow can branch on `id` and `status` without reshaping this list.
 */
export type ConnectionStatus = "coming-soon";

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
    status: "coming-soon",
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
    description: "Activities from a Garmin watch.",
    icon: "garmin",
    status: "coming-soon",
  },
];

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  "coming-soon": "Coming soon",
};

export function connectionStatusLabel(status: ConnectionStatus): string {
  return STATUS_LABELS[status];
}
