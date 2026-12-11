import Link from "next/link";
import WallCard from "@/components/WallCard";
import WorkoutPost from "@/components/WorkoutPost";
import BoardRow from "@/components/BoardRow";
import Avatar from "@/components/ui/Avatar";
import Streak from "@/components/ui/Streak";
import { MARCUS_CARD, PRIYA_CARD } from "@/lib/seed";
import { SEEDED_WORKOUTS } from "@/lib/seed-workouts";

const steps: [string, string][] = [
  ["Check in", "Gym with a photo, or one of two rest days a week."],
  ["Or file an excuse", "Sick or injured only. Photo and a note."],
  ["Friends rule", "Approve keeps the streak. Call BS puts you on the Wall of Shame."],
];

const heroPost = SEEDED_WORKOUTS[0];
const feedPhotos = SEEDED_WORKOUTS.slice(1, 3);

export default function Home() {
  return (
    <>
      {/* Top bar: a black band across the full width */}
      <header className="on-dark bg-bg">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 md:px-8">
          <span className="text-[1.0625rem] font-semibold tracking-tight">Showup</span>
          <nav className="flex items-center gap-1">
            <Link href="/login" className="btn btn-ghost">
              Sign in
            </Link>
            <Link href="/signup" className="btn btn-secondary btn-sm">
              Sign up
            </Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl px-4 md:px-8">

      <main>
        {/* Hero */}
        <section className="flex flex-col gap-5 pt-5 md:grid md:grid-cols-[1.1fr_1fr] md:gap-x-16 md:gap-y-8 md:pt-10">
          <div className="md:col-start-1 md:row-start-1 md:self-end">
            <h1 className="text-[1.875rem] font-semibold leading-[1.05] tracking-tight md:text-6xl">
              Show up. No excuses. Or go on the Wall of Shame.
            </h1>
            <p className="mt-3 max-w-md text-[0.9375rem] leading-snug text-mute md:mt-5 md:text-lg">
              Post a workout photo every day. Miss one and an AI scout writes you up for everyone to
              see.
            </p>
          </div>

          <div className="md:col-start-2 md:row-span-2 md:row-start-1 md:self-center">
            <div className="md:ml-auto md:w-full md:max-w-[32rem]">
              <div className="hidden w-72 md:ml-auto md:block">
                <WorkoutPost post={heroPost} priority />
              </div>
              <div className="relative z-10 md:-mt-8 md:w-[22rem] md:rounded-[24px] md:bg-bg md:p-1">
                <WallCard card={MARCUS_CARD} />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row md:col-start-1 md:row-start-2 md:self-start">
            <Link href="/demo" className="btn btn-primary">
              Rule on Marcus&apos;s excuse
            </Link>
            <Link href="/signup" className="btn btn-secondary">
              Sign up
            </Link>
          </div>

          <div className="mt-4 md:hidden">
            <WorkoutPost post={heroPost} />
          </div>
        </section>

        {/* Three feeds */}
        <section className="mt-20 md:mt-28">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">Three feeds.</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-5">
            <article className="card flex flex-col p-4 md:col-span-3 md:row-span-2 md:p-5">
              <h3 className="text-lg font-semibold">Workouts</h3>
              <p className="text-[0.9375rem] text-mute">Public gym posts. Photo, streak, caption.</p>
              <div className="mt-4 grid flex-1 grid-cols-2 gap-3">
                {feedPhotos.map((p) => (
                  <figure key={p.id} className="flex flex-col">
                    <div className="relative aspect-[4/5] overflow-hidden rounded-[12px] bg-raised md:aspect-auto md:min-h-64 md:flex-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.photoUrl}
                        alt={p.caption ? `${p.name}: ${p.caption}` : `${p.name} at the gym`}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    </div>
                    <figcaption className="mt-2 flex items-center gap-2">
                      <Avatar name={p.name} size="sm" />
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.name}</span>
                      <Streak days={p.streak} size="sm" />
                    </figcaption>
                  </figure>
                ))}
              </div>
            </article>

            <article className="card p-4 md:col-span-2 md:p-5">
              <h3 className="text-lg font-semibold">Friends</h3>
              <p className="text-[0.9375rem] text-mute">Your groups. One streak board each.</p>
              <ul className="-mx-4 mt-3 divide-y divide-line border-t border-line md:-mx-5">
                <BoardRow name="Dre" streak={12} status="checked_in" />
                <BoardRow name="Marcus" streak={9} status="pending" />
                <BoardRow name="Priya" streak={0} status="none" onWall />
              </ul>
            </article>

            <article className="card p-4 md:col-span-2 md:p-5">
              <h3 className="text-lg font-semibold">Wall of Shame</h3>
              <p className="text-[0.9375rem] text-mute">Everyone who missed a day.</p>
              <WallCard card={PRIYA_CARD} className="mt-4" />
            </article>
          </div>
        </section>

        {/* How a day goes */}
        <section className="mt-20 md:mt-28">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">How a day goes.</h2>
          <ol className="mt-6 grid gap-6 md:grid-cols-3 md:gap-8">
            {steps.map(([title, body], i) => (
              <li key={title} className="border-t border-line-strong pt-4">
                <span className="num text-sm text-dim">{i + 1}</span>
                <p className="mt-2 text-lg font-semibold">{title}</p>
                <p className="mt-1 text-[0.9375rem] text-mute">{body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Closing band */}
        <section className="card mt-20 grid items-center gap-6 p-5 md:mt-28 md:grid-cols-2 md:gap-12 md:p-10">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight md:text-4xl">
              Marcus says he is sick. You decide.
            </h2>
            <Link href="/demo" className="btn btn-secondary mt-6">
              Rule on it
            </Link>
          </div>
          <div className="rounded-[12px] bg-raised p-4">
            <div className="flex items-center gap-3">
              <Avatar name="Marcus" />
              <span className="flex-1 font-semibold">Marcus</span>
              <Streak days={9} />
            </div>
            <div className="mt-4 flex gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/demo/thermometer.svg"
                alt="Marcus's evidence: a thermometer"
                loading="lazy"
                className="h-20 w-20 shrink-0 rounded-[12px] bg-surface object-cover"
              />
              <div className="min-w-0">
                <span className="chip">Sick</span>
                <p className="mt-2 text-[0.9375rem]">Thermometer, 98.6</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-20 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line py-6 text-sm">
        <span className="font-semibold">Showup</span>
        <Link href="/workouts" className="text-mute hover:text-fg">
          Workouts
        </Link>
        <Link href="/wall" className="text-mute hover:text-fg">
          Wall of Shame
        </Link>
        <Link href="/login" className="text-mute hover:text-fg">
          Sign in
        </Link>
      </footer>
      </div>
    </>
  );
}
