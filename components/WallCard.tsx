import type { WallCardData } from "@/lib/rules";
import { daysLabel } from "@/lib/rules";
import Avatar from "@/components/ui/Avatar";

interface WallCardProps {
  card: WallCardData;
  /** Undefined shows everything. Otherwise how many of the 5 items (4 stats, then the report) are shown. */
  revealed?: number;
  /** Kept for compatibility. Ignored: cards are never rotated. */
  tilt?: boolean;
  className?: string;
}

function shown(revealed: number | undefined, index: number): boolean {
  return revealed === undefined || revealed > index;
}

function hiddenStyle(visible: boolean): React.CSSProperties {
  return visible ? {} : { visibility: "hidden" };
}

export default function WallCard({ card, revealed, className }: WallCardProps) {
  const stats: { label: string; value: string; className: string }[] = [
    { label: "Streak lost", value: daysLabel(card.streakLost), className: "num" },
    { label: "Excuse", value: card.excuse, className: "" },
    { label: "Evidence", value: card.evidence, className: "" },
    { label: "Ruling", value: card.ruling, className: "text-shame" },
  ];

  return (
    <article aria-label={`Wall of Shame card for ${card.name}`} className={`card on-dark p-5 ${className ?? ""}`}>
      <header className="flex items-center gap-3">
        <Avatar name={card.name} dimmed />
        <h2 className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight">{card.name}</h2>
        <span className="chip chip-shame shrink-0">Wall of Shame</span>
      </header>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        {stats.map((s, i) => (
          <div key={s.label} className="min-w-0" style={hiddenStyle(shown(revealed, i))}>
            <dt className="text-xs text-dim">{s.label}</dt>
            <dd className={`mt-0.5 break-words text-[0.9375rem] font-medium leading-snug ${s.className}`}>
              {s.value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 border-t border-line pt-3" style={hiddenStyle(shown(revealed, 4))}>
        <p className="text-xs text-dim">Scouting report</p>
        <p className="mt-1 text-[0.9375rem] leading-snug text-mute">{card.report}</p>
      </div>
    </article>
  );
}
