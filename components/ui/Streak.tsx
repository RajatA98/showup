import { FireIcon } from "@phosphor-icons/react/dist/ssr";

/** The streak count with a flame. Grey and flameless at zero or when on the wall. */
export default function Streak({
  days,
  size = "md",
  dead = false,
}: {
  days: number;
  size?: "sm" | "md" | "lg";
  dead?: boolean;
}) {
  const off = dead || days === 0;
  const text = size === "lg" ? "text-4xl" : size === "md" ? "text-xl" : "text-sm";
  const icon = size === "lg" ? 28 : size === "md" ? 18 : 14;
  return (
    <span
      className={`num inline-flex items-center gap-1 font-semibold ${text} ${off ? "text-dim" : "text-ember"}`}
      aria-label={`${days} day streak`}
    >
      {!off && <FireIcon size={icon} weight="fill" aria-hidden="true" />}
      {days}
    </span>
  );
}
