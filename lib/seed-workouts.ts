import type { WorkoutPostData } from "@/components/WorkoutPost";

/** Example posts so the Workouts feed and the landing page are never empty. */
export const SEEDED_WORKOUTS: WorkoutPostData[] = [
  { id: "seed-1", name: "Dre", streak: 12, photoUrl: "/seed/w1.jpg", caption: "Deadlifts. 5 by 5.", when: "1h ago" },
  { id: "seed-2", name: "Aaliyah", streak: 47, photoUrl: "/seed/w3.jpg", caption: "Empty gym at 6am.", when: "3h ago" },
  { id: "seed-3", name: "Tomasz", streak: 8, photoUrl: "/seed/w4.jpg", caption: "Grip gave out before the back did.", when: "5h ago" },
  { id: "seed-4", name: "Noor", streak: 23, photoUrl: "/seed/w5.jpg", caption: "Core day. Counted every one.", when: "7h ago" },
  { id: "seed-5", name: "Kenji", streak: 3, photoUrl: "/seed/w8.jpg", caption: null, when: "9h ago" },
  { id: "seed-6", name: "Imani", streak: 61, photoUrl: "/seed/w6.jpg", caption: "Squats. Same bar, more plates.", when: "11h ago" },
];
