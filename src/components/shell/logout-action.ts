"use server";

import { signOut } from "@/lib/auth";
import { unstable_rethrow } from "next/navigation";

export async function logoutAction(): Promise<{ success: boolean; error?: string }> {
  try {
    await signOut({ redirectTo: "/login" });
    return { success: true };
  } catch (error) {
    // signOut redirects by throwing, so Next has to see that signal rather than this catch
    unstable_rethrow(error);
    console.error("Logout failed:", error);
    return { success: false, error: "Failed to log out. Please try again." };
  }
}
