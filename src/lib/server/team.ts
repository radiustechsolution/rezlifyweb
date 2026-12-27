import { cookies } from "next/headers";

/** The header that says whose account a team member is working on. The API checks it on every call. */
export async function teamHeaders(): Promise<Record<string, string>> {
  const id = (await cookies()).get("rz_team")?.value ?? "";
  return /^[0-9A-Za-z]{26}$/.test(id) ? { "X-Team": id } : {};
}

export async function forgetTeam(): Promise<void> {
  const jar = await cookies();
  jar.delete("rz_team");
  jar.delete("rz_team_as");
}
