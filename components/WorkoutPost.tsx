import Avatar from "@/components/ui/Avatar";
import Streak from "@/components/ui/Streak";

export interface WorkoutPostData {
  id: string;
  name: string;
  streak: number;
  photoUrl: string;
  caption?: string | null;
  /** Already formatted, for example "2h ago". */
  when: string;
  /** Posted for an earlier day in the open week. */
  backfilled?: boolean;
}

/** One gym check-in in a feed: who, the photo, the caption, the streak. */
export default function WorkoutPost({ post, priority = false }: { post: WorkoutPostData; priority?: boolean }) {
  return (
    <article className="card overflow-hidden">
      <header className="flex items-center gap-3 px-4 py-3">
        <Avatar name={post.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.9375rem] font-semibold leading-tight">{post.name}</p>
          <p className="text-xs text-dim">
            {post.when}
            {post.backfilled ? " · posted later" : ""}
          </p>
        </div>
        <Streak days={post.streak} />
      </header>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={post.photoUrl}
        alt={post.caption ? `${post.name}: ${post.caption}` : `${post.name} at the gym`}
        loading={priority ? "eager" : "lazy"}
        className="aspect-[4/5] w-full bg-raised object-cover"
      />
      <footer className="px-4 py-3">
        <p className="text-[0.9375rem]">
          <span className="font-semibold">Day {post.streak}.</span>{" "}
          {post.caption ? <span className="text-mute">{post.caption}</span> : null}
        </p>
      </footer>
    </article>
  );
}
