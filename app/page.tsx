import Link from "next/link";
import WallCard from "@/components/WallCard";
import { MARCUS_CARD, PRIYA_CARD } from "@/lib/seed";

const primary =
  "font-display inline-flex min-h-[52px] w-full items-center justify-center bg-gold px-6 text-xl font-black text-ink sm:w-auto";
const secondary =
  "font-display inline-flex min-h-[52px] w-full items-center justify-center border-2 border-paper px-6 text-xl font-black text-paper sm:w-auto";

const steps: [string, string][] = [
  ["Check in", "Post a gym photo every day. Two rest days a week."],
  ["File an excuse", "Sick or injured only. A photo and a note."],
  ["Others rule", "Approve keeps the streak. Call BS puts you on the Wall of Shame."],
];

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-5xl px-5 pb-16 pt-4 md:px-8 md:pt-10">
      {/* First screen */}
      <section className="grid gap-x-12 gap-y-5 md:min-h-[calc(100svh-5rem)] md:grid-cols-2 md:content-center">
        <div className="md:col-start-1 md:row-start-1 md:self-end">
          <p className="font-display text-2xl font-black tracking-wide">Showup</p>
          <h1 className="font-display mt-2 text-[32px] font-black leading-[1.02] md:mt-6 md:text-6xl">
            Show up. No excuses. Or go on the Wall of Shame.
          </h1>
          <p className="mt-2 text-[15px] leading-snug text-mute md:mt-5 md:text-lg">
            Post a workout photo every day. Miss one and a card like this goes up, written by an
            AI scout.
          </p>
        </div>

        <div className="md:col-start-2 md:row-span-2 md:row-start-1 md:self-center">
          <WallCard card={MARCUS_CARD} tilt />
        </div>

        <div className="flex flex-col gap-3 md:col-start-1 md:row-start-2 md:self-start">
          <Link href="/demo" className={primary}>
            Rule on Marcus&apos;s excuse
          </Link>
          <div className="flex items-center gap-5">
            <Link href="/signup" className={`${secondary} flex-1 sm:flex-none`}>
              Sign up
            </Link>
            <Link href="/login" className="shrink-0 underline underline-offset-4">
              Sign in
            </Link>
          </div>
        </div>
      </section>

      {/* The excuse */}
      <section className="mt-20 border-t-2 border-line pt-8">
        <h2 className="font-display text-4xl font-black leading-none md:text-5xl">
          Marcus says he is sick. You decide.
        </h2>
        <div className="mt-6 max-w-xl border-2 border-line p-5">
          <p className="font-display text-3xl font-black">Marcus</p>
          <dl className="mt-3 space-y-1">
            <div className="statline">
              <dt>Reason</dt>
              <span className="leader" aria-hidden="true" />
              <dd className="font-display text-lg font-black">Sick</dd>
            </div>
            <div className="statline">
              <dt>Note</dt>
              <span className="leader" aria-hidden="true" />
              <dd className="font-display text-lg font-black">Thermometer, 98.6</dd>
            </div>
            <div className="statline">
              <dt>Streak</dt>
              <span className="leader" aria-hidden="true" />
              <dd className="font-display text-lg font-black text-gold">9 🔥</dd>
            </div>
          </dl>
          <Link href="/demo" className={`${primary} mt-5`}>
            Rule on it
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="mt-20 border-t-2 border-line pt-8">
        <h2 className="font-display text-4xl font-black leading-none md:text-5xl">How it works</h2>
        <ol className="mt-6 grid gap-6 md:grid-cols-3">
          {steps.map(([title, body], i) => (
            <li key={title} className="border-t-2 border-paper pt-3">
              <p className="font-display text-5xl font-black leading-none text-gold">{i + 1}</p>
              <p className="font-display mt-2 text-2xl font-black">{title}</p>
              <p className="mt-1 text-mute">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* The no-show */}
      <section className="mt-20 border-t-2 border-line pt-8">
        <h2 className="font-display text-4xl font-black leading-none md:text-5xl">
          Not showing up is worse.
        </h2>
        <div className="mt-6 max-w-xl">
          <WallCard card={PRIYA_CARD} />
        </div>
      </section>

      {/* Close */}
      <section className="mt-20 border-t-2 border-line pt-8">
        <p className="font-display text-4xl font-black leading-none md:text-5xl">
          Show up. No excuses.
        </p>
        <Link href="/signup" className={`${primary} mt-6`}>
          Sign up
        </Link>
      </section>
    </main>
  );
}
