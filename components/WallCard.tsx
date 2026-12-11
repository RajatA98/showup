import type { WallCardData } from "@/lib/rules";
import { daysLabel } from "@/lib/rules";

interface WallCardProps {
  card: WallCardData;
  /** Undefined shows everything. Otherwise how many of the 5 items (4 stat lines, then the report) are shown. */
  revealed?: number;
  tilt?: boolean;
  className?: string;
}

function shown(revealed: number | undefined, index: number): boolean {
  return revealed === undefined || revealed > index;
}

function hiddenStyle(visible: boolean): React.CSSProperties {
  return visible ? {} : { visibility: "hidden" };
}

export default function WallCard({ card, revealed, tilt, className }: WallCardProps) {
  const stats: [string, string][] = [
    ["Streak lost", daysLabel(card.streakLost)],
    ["Excuse", card.excuse],
    ["Evidence", card.evidence],
    ["Ruling", card.ruling],
  ];

  return (
    <article
      aria-label={`Wall of Shame card for ${card.name}`}
      className={`bg-paper text-ink px-5 py-4 sm:px-7 sm:py-6 ${tilt ? "-rotate-1" : ""} ${className ?? ""}`}
    >
      <p className="font-display text-xl font-black tracking-wide text-shame sm:text-2xl">
        WALL OF SHAME
      </p>
      <h2 className="font-display mt-1 break-words text-6xl font-black uppercase leading-[0.9] sm:text-7xl">
        {card.name}
      </h2>
      <dl className="mt-3 space-y-1 text-[15px] sm:text-base">
        {stats.map(([label, value], i) => (
          <div key={label} className="statline" style={hiddenStyle(shown(revealed, i))}>
            <dt className="shrink-0">{label}</dt>
            <span className="leader" aria-hidden="true" />
            <dd
              className={`font-display text-lg font-black leading-tight text-right ${
                label === "Ruling" ? "text-shame" : ""
              }`}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 border-t-2 border-ink pt-2" style={hiddenStyle(shown(revealed, 4))}>
        <p className="font-display text-sm font-black uppercase tracking-wider">Scouting report</p>
        <p className="font-type mt-1 text-[15px] leading-snug sm:text-base">{card.report}</p>
      </div>
    </article>
  );
}
