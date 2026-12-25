import type { ReactNode } from "react";
import Avatar from "@/components/ui/Avatar";
import Streak from "@/components/ui/Streak";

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

function StatusChip({ status, onWall, label }: { status: BoardRowStatus; onWall?: boolean; label?: string }) {
  if (onWall) return <span className="chip chip-shame">On the Wall of Shame</span>;
  if (label && status === "none") return <span className="chip">{label}</span>;
  if (status === "none") return <span className="text-xs text-dim">{STATUS_TEXT.none}</span>;
  const tone = status === "checked_in" ? "chip-ok" : status === "pending" ? "chip-ember" : "";
  return <span className={`chip ${tone}`}>{label ?? STATUS_TEXT[status]}</span>;
}

/** One person on a group board. Meant to sit in a `.card` list with `divide-y divide-line`. */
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
    <li className="px-4 py-3">
      <div className="flex items-center gap-3">
        <Avatar name={name} dimmed={onWall} />
        <div className="min-w-0 flex-1">
          <p
            className={`flex items-center gap-2 text-[0.9375rem] font-semibold leading-tight ${
              onWall ? "text-mute" : ""
            }`}
          >
            <span className="truncate">{name}</span>
            {isYou && !onWall ? <span className="chip shrink-0">You</span> : null}
          </p>
          <div className="mt-1">
            <StatusChip status={status} onWall={onWall} label={statusLabel} />
          </div>
        </div>
        <Streak days={onWall ? 0 : streak} dead={onWall} />
      </div>
      {children ? <div className="mt-3">{children}</div> : null}
    </li>
  );
}
