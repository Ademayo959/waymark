import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * The goal typed into the landing-page hero is stored in the user's metadata
 * at sign-up (there's no session yet when email confirmation is on). Once the
 * user has a session, turn it into a real goal, exactly once.
 */
export async function importFirstGoal(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  const goal = typeof user?.user_metadata?.first_goal === "string" ? user.user_metadata.first_goal.trim() : "";
  if (!user || !goal || user.user_metadata?.first_goal_saved) return;

  const { error } = await supabase.from("goals").insert({ title: goal.slice(0, 200) });
  if (error) {
    console.error("importFirstGoal failed:", error.code, error.message);
    return;
  }
  await supabase.auth.updateUser({ data: { first_goal_saved: true } });
}
