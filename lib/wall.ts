/** A card on the live wall belongs to a member and is not hidden.
 *  Demo rows from the original wall migration have a null user_id. */
export function isVisibleMemberCard(row: {
  user_id?: string | null;
  hidden?: boolean;
}): boolean {
  return row.user_id != null && row.hidden !== true;
}
