import type { ReactNode } from "react";

export type BoardRowStatus = "checked_in" | "resting" | "pending" | "none";

interface BoardRowProps {
  name: string;
  streak: number;
  status: BoardRowStatus;
  onWall?: boolean;
  isYou?: boolean;
  /** Overrides the status text, for states the status set does not cover (for example "Excused"). */
  statusLabel?: string;
  children?: ReactNode;
}

const STATUS_TEXT: Record<BoardRowStatus, string> = {
  checked_in: "Checked in",
  resting: "Resting",
  pending: "Excuse pending",
  none: "Nothing yet",
};

export default function BoardRow({
  name,
  streak,
  status,
  onWall,
  isYou,
  statusLabel,
  children,
}: BoardRowProps) {
  return (
    <li className={`border-b-2 border-line py-3 ${onWall ? "text-mute" : ""}`}>
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="font-display truncate text-3xl font-black leading-none">
            {name}
            {isYou && !onWall ? (
              <span className="ml-2 align-middle text-sm font-bold uppercase tracking-wider text-mute">
                you
              </span>
            ) : null}
          </p>
          {onWall ? (
            <p className="font-display mt-1 text-sm font-black tracking-wide text-shame">
              ON THE WALL OF SHAME
            </p>
          ) : (
            <p className={`mt-1 text-sm ${status === "pending" ? "text-paper" : "text-mute"}`}>
              {statusLabel ?? STATUS_TEXT[status]}
            </p>
          )}
        </div>
        <p
          className={`font-display shrink-0 text-4xl font-black leading-none tabular-nums ${
            onWall ? "text-mute" : "text-gold"
          }`}
          aria-label={`Streak ${onWall ? 0 : streak}`}
        >
          {onWall ? 0 : streak}
          {onWall ? null : <span className="ml-1 text-3xl">🔥</span>}
        </p>
      </div>
      {children ? <div className="mt-3">{children}</div> : null}
    </li>
  );
}
