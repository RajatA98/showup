const TONES = [
  "bg-[#fde8df] text-[#a8380c]",
  "bg-[#e3f3ea] text-[#1c6b3f]",
  "bg-[#e6eafb] text-[#3346a8]",
  "bg-[#f3e6f7] text-[#7a3391]",
  "bg-[#f4efd6] text-[#74620f]",
];

function toneFor(name: string): string {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length];
}

const SIZES = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
} as const;

/** A round initial. The tint is picked from the name so each person keeps the same one. */
export default function Avatar({
  name,
  size = "md",
  dimmed = false,
}: {
  name: string;
  size?: keyof typeof SIZES;
  dimmed?: boolean;
}) {
  const initial = (name.trim()[0] ?? "?").toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${SIZES[size]} ${
        dimmed ? "bg-raised text-dim" : toneFor(name)
      }`}
    >
      {initial}
    </span>
  );
}
