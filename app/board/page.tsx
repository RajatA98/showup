import { redirect } from "next/navigation";

/** The board now lives on each group page under /friends. */
export default function BoardPage() {
  redirect("/friends");
}
