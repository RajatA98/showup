import type { ReactNode } from "react";
import { AppleLogoIcon, HeartbeatIcon, WatchIcon } from "@phosphor-icons/react/dist/ssr";
import {
  connectionStatusLabel,
  type ConnectedApp,
  type ConnectedAppIcon,
  type ConnectionStatus,
} from "@/lib/connected-apps";

const ICONS = {
  apple: AppleLogoIcon,
  "health-connect": HeartbeatIcon,
  garmin: WatchIcon,
} as const satisfies Record<ConnectedAppIcon, typeof AppleLogoIcon>;

function ConnectionStatus({ status }: { status: ConnectionStatus }) {
  return <span className="chip shrink-0 whitespace-nowrap">{connectionStatusLabel(status)}</span>;
}

function ConnectedAppRow({ app, action }: { app: ConnectedApp; action?: ReactNode }) {
  const Icon = ICONS[app.icon];
  return (
    <li className="flex items-start gap-3 px-4 py-3.5" data-connection-id={app.id}>
      <span
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-raised text-fg"
        aria-hidden="true"
      >
        <Icon size={22} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">{app.name}</p>
        <p className="mt-0.5 text-sm text-mute">{app.description}</p>
        <div className="mt-2">
          {action ?? <ConnectionStatus status={app.status} />}
        </div>
      </div>
    </li>
  );
}

/** One row per connection. A row in `actions` shows its controls in place of the status. */
export default function ConnectedApps({
  apps,
  actions = {},
}: {
  apps: readonly ConnectedApp[];
  actions?: Record<string, ReactNode>;
}) {
  return (
    <ul className="card divide-y divide-line overflow-hidden">
      {apps.map((app) => (
        <ConnectedAppRow key={app.id} app={app} action={actions[app.id]} />
      ))}
    </ul>
  );
}
