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

/** One row per connection. The status switch is where a real connect action goes later. */
function ConnectionStatus({ status }: { status: ConnectionStatus }) {
  switch (status) {
    case "coming-soon":
      return <span className="chip shrink-0 whitespace-nowrap">{connectionStatusLabel(status)}</span>;
    default: {
      const uncovered: never = status;
      return uncovered;
    }
  }
}

function ConnectedAppRow({ app }: { app: ConnectedApp }) {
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
          <ConnectionStatus status={app.status} />
        </div>
      </div>
    </li>
  );
}

export default function ConnectedApps({ apps }: { apps: readonly ConnectedApp[] }) {
  return (
    <ul className="card divide-y divide-line overflow-hidden">
      {apps.map((app) => (
        <ConnectedAppRow key={app.id} app={app} />
      ))}
    </ul>
  );
}
