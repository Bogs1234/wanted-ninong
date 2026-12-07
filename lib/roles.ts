import type { Database } from "@/lib/database.types";

export type Role = Database["public"]["Enums"]["member_role"];

/**
 * Shown in this order (Role design, then Friend). The database keeps each member's list in its
 * own order (inaanak, ninong, relative, friend; migration 0011) and the first is their main role
 * (`role`), which picks their home screen. Never work out the main role here: read `role`.
 *
 * Because an Inaanak is always alone and Ninong comes next in that order:
 *   role === "inaanak"  <=> the member is only an Inaanak
 *   role === "ninong"   <=> the member is a Ninong (maybe also a Relative / Friend)
 * so those checks stay exact. Relative / Friend may be hidden behind Ninong: use isSpotterRole()
 * for the main role, or hasRole() when you need to know about every role.
 */
export const ROLES: Role[] = ["inaanak", "relative", "ninong", "friend"];

/** Copy and colours from design/screens/Role.dc.html and Approve.dc.html (Friend: no design, follows Relative). */
export const ROLE_INFO: Record<
  Role,
  { label: string; mark: string; tile: string; title: string; desc: string; tag: string }
> = {
  inaanak: {
    label: "Inaanak",
    mark: "I",
    tile: "bg-red",
    title: "I’m an Inaanak",
    desc: "I’m looking for my ninongs!",
    tag: "bg-wanted-bg text-wanted-fg",
  },
  ninong: {
    label: "Ninong",
    mark: "N",
    tile: "bg-gold-dark",
    title: "I’m a Ninong",
    desc: "Uh-oh… the kids are looking for me",
    tag: "bg-spotted-bg text-spotted-fg",
  },
  relative: {
    label: "Relative",
    mark: "R",
    tile: "bg-green",
    title: "I’m a Relative",
    desc: "I’ll help spot ninongs for the kids",
    tag: "bg-caught-bg text-caught-fg",
  },
  friend: {
    label: "Friend",
    mark: "F",
    tile: "bg-avatar-purple",
    title: "I’m a Friend",
    desc: "I’ll help spot ninongs too",
    tag: "bg-[#ECE4F6] text-avatar-purple",
  },
};

/** Relatives and friends play the same way: they spot ninongs for the kids. */
export const isSpotterRole = (r: Role) => r === "relative" || r === "friend";

/** Does this member play this role here? */
export const hasRole = (m: { roles: Role[] }, r: Role) => m.roles.includes(r);

/** Same order as ROLES, no repeats. */
export const sortRoles = (rs: Role[]): Role[] => ROLES.filter((r) => rs.includes(r));

/**
 * Tap a role on the "Who are you?" screen. Several roles are fine, but an Inaanak stays alone:
 * picking Inaanak clears the others, and picking any other role clears Inaanak.
 */
export function toggleRole(current: Role[], r: Role): Role[] {
  if (current.includes(r)) return current.filter((x) => x !== r);
  if (r === "inaanak") return ["inaanak"];
  return sortRoles([...current.filter((x) => x !== "inaanak"), r]);
}

/**
 * Changing roles after joining (migration 0012): anyone can switch, but a Ninong a kid has
 * already challenged keeps Ninong. Inaanak is locked too then, because picking it clears Ninong.
 */
export function lockedRolesFor(current: Role[], challenged: boolean): Role[] {
  return challenged && current.includes("ninong") ? ["ninong", "inaanak"] : [];
}

/** Would this change end the member's own hunts (no longer an Inaanak)? */
export const dropsInaanak = (before: Role[], after: Role[]) =>
  before.includes("inaanak") && !after.includes("inaanak");

/** Same roles, ignoring order? */
export const sameRoles = (a: Role[], b: Role[]) => sortRoles(a).join() === sortRoles(b).join();

/** "Ninong", "Ninong & Relative", "Ninong, Relative & Friend". */
export function rolesLabel(rs: Role[]): string {
  const labels = sortRoles(rs).map((r) => ROLE_INFO[r].label);
  if (labels.length <= 1) return labels[0] ?? "";
  return `${labels.slice(0, -1).join(", ")} & ${labels[labels.length - 1]}`;
}

export const NICKNAME_MAX = 30;
export const FAMILY_NAME_MAX = 40;
