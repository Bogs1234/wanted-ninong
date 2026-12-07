import { Pencil } from "lucide-react";
import Link from "next/link";
import { rolesLabel, type Role } from "@/lib/roles";

/**
 * /me: your roles in this family, with a link to change them (/f/[fid]/roles). Ninongs have no
 * Family tab, so this is their way in; everyone else can use it too.
 */
export function MyRolesCard({ fid, familyName, roles }: { fid: string; familyName: string; roles: Role[] }) {
  return (
    <section
      aria-labelledby="my-roles-title"
      className="mt-4 flex flex-col gap-2.5 rounded-[20px] border-2 border-line bg-white px-4 py-3.5"
    >
      <div>
        <h2 id="my-roles-title" className="font-display text-[19px] leading-[1.1] font-extrabold">
          My roles
        </h2>
        <p className="text-[13px] font-semibold text-muted">
          In {familyName}: {rolesLabel(roles)}
        </p>
      </div>
      <Link
        href={`/f/${fid}/roles`}
        className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-line text-[14px] font-extrabold text-green"
      >
        <Pencil size={16} strokeWidth={2.4} aria-hidden />
        Change my roles
      </Link>
    </section>
  );
}
