import type { Database } from "@/lib/database.types";

export type Role = Database["public"]["Enums"]["member_role"];
export const ROLES: Role[] = ["inaanak", "relative", "ninong"];

/** Copy and colours from design/screens/Role.dc.html and Approve.dc.html. */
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
  relative: {
    label: "Relative",
    mark: "R",
    tile: "bg-green",
    title: "I’m a Relative",
    desc: "I’ll help spot ninongs for the kids",
    tag: "bg-caught-bg text-caught-fg",
  },
  ninong: {
    label: "Ninong",
    mark: "N",
    tile: "bg-gold-dark",
    title: "I’m a Ninong",
    desc: "Uh-oh… the kids are looking for me",
    tag: "bg-spotted-bg text-spotted-fg",
  },
};

export const NICKNAME_MAX = 30;
export const FAMILY_NAME_MAX = 40;
