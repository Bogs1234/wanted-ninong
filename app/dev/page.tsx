import { Camera, Eye, Image as ImageIcon, Plus, Search, User, Users, AlignLeft } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AddToHomeScreenTip } from "@/components/pwa/AddToHomeScreenTip";
import { Avatar } from "@/components/ui/Avatar";
import { BottomNav } from "@/components/ui/BottomNav";
import { BUDDY_LABELS, BuddyIcon } from "@/components/ui/BuddyIcon";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { BadgeBagIcon, Parol } from "@/components/ui/icons";
import { Lights } from "@/components/ui/Lights";
import { StatusPill } from "@/components/ui/StatusPill";
import { BUDDIES } from "@/lib/avatar";

export const metadata: Metadata = { title: "Components · Wanted: Ninong", robots: { index: false } };

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-[22px] font-extrabold text-red-dark">{title}</h2>
      {children}
    </section>
  );
}

/** Component gallery for checking the design. Hidden on the live (production) site only. */
export default function DevPage() {
  if (process.env.VERCEL_ENV === "production") notFound();

  return (
    <div className="flex flex-col">
      <header className="relative overflow-hidden rounded-b-[28px] bg-green px-5 pt-[42px] pb-6 text-white">
        <Lights on="green" />
        <h1 className="font-display text-[30px] leading-none font-extrabold">Component check</h1>
        <p className="mt-1 text-[13px] font-extrabold text-mint">Phase 0 · base components</p>
      </header>

      <main className="flex flex-col gap-8 px-5 py-6">
        <Section title="Lights">
          <div className="relative h-[46px] rounded-[18px] border-2 border-line bg-cream">
            <Lights on="cream" />
          </div>
          <div className="relative h-[46px] rounded-[18px] bg-green">
            <Lights on="green" />
          </div>
        </Section>

        <Section title="Buttons">
          <Button color="red" fullWidth icon={<Eye size={22} strokeWidth={2.4} aria-hidden />}>
            Huli ka, Ninong!
          </Button>
          <Button color="green" fullWidth>
            Ask to join
          </Button>
          <Button color="gold" fullWidth>
            Accept the challenge!
          </Button>
          <div className="flex gap-2.5">
            <Button size="md" className="flex-1" icon={<Camera size={20} strokeWidth={2.4} aria-hidden />}>
              Take a selfie
            </Button>
            <Button
              size="md"
              variant="outline"
              className="flex-1"
              icon={<ImageIcon size={20} strokeWidth={2.4} aria-hidden />}
            >
              From gallery
            </Button>
          </div>
          <Button variant="outline" color="green" fullWidth href="/dev">
            Sightings (link)
          </Button>
          <Button disabled fullWidth>
            Disabled
          </Button>
        </Section>

        <Section title="Status pills">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status="wanted" />
            <StatusPill status="spotted" />
            <StatusPill status="caught" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status="spotted" size="md">
              Spotted 15 min ago
            </StatusPill>
            <StatusPill status="caught" size="md">
              Caught
            </StatusPill>
          </div>
        </Section>

        <Section title="Avatars">
          <div className="flex flex-wrap items-end gap-5 pt-5">
            <Avatar name="Ninong Jun" size={68} santaHat />
            <Avatar name="Ninong Rey" size={68} santaHat />
            <Avatar name="Ninong Boy" size={68} santaHat />
            <Avatar name="Ninong Carlo" size={68} santaHat />
            <Avatar name="Lola Nena" size={68} santaHat />
          </div>
          <p className="text-[13px] text-muted">Initials, colour picked from the name, with Santa hat.</p>
          <div className="flex flex-wrap items-end gap-5 pt-4">
            {BUDDIES.map((b) => (
              <Avatar key={b} name={`Mika ${b}`} buddy={b} size={56} santaHat={b !== "snowman"} />
            ))}
          </div>
          <p className="text-[13px] text-muted">Christmas buddies (snowman without hat).</p>
          <div className="flex flex-wrap items-end gap-5 pt-4">
            <Avatar name="Tita Lorna" size={48} />
            <Avatar name="Paolo" size={36} frame="plain" />
            <Avatar name="Bea" size={28} frame="plain" />
            <Avatar name="Mika" size={120} buddy="star" santaHat />
          </div>
          <p className="text-[13px] text-muted">Sizes, plain frame, and a big one like the profile screen.</p>
        </Section>

        <Section title="Buddy icons">
          <div className="flex flex-wrap gap-3">
            {BUDDIES.map((b) => (
              <span
                key={b}
                className="flex h-[52px] w-[52px] items-center justify-center rounded-full border-2 border-line bg-white"
                title={BUDDY_LABELS[b]}
              >
                <BuddyIcon buddy={b} />
              </span>
            ))}
          </div>
        </Section>

        <Section title="Cards">
          <Card className="flex items-center gap-3.5 p-3.5">
            <Avatar name="Ninong Jun" size={48} santaHat frame="plain" />
            <div className="min-w-0 flex-1">
              <div className="font-display text-[18px] leading-tight font-extrabold">Ninong Jun</div>
              <div className="text-[13px] text-muted">Mika, Paolo & Bea are looking</div>
            </div>
            <StatusPill status="spotted" />
          </Card>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ["Ninong Jun", "spotted", "SM North EDSA, QC · 15 min ago"],
                ["Ninong Carlo", "caught", "Aguinaldo received!"],
              ] as const
            ).map(([name, status, seen]) => (
              <Card key={name} className="flex flex-col items-center overflow-hidden pb-3">
                <div className="w-full bg-red py-[3px] text-center font-display text-[14px] font-extrabold tracking-[0.18em] text-white">
                  WANTED
                </div>
                <Avatar name={name} size={68} santaHat className="mt-4" />
                <div className="mt-2 font-display text-[18px] leading-tight font-extrabold">{name}</div>
                <StatusPill status={status} className="mt-1.5" />
                <div className="mt-2 px-2 text-center text-[12px] leading-snug text-muted">{seen}</div>
              </Card>
            ))}
          </div>
        </Section>

        <Section title="iPhone tip">
          <AddToHomeScreenTip forceShow />
          <p className="text-[13px] text-muted">
            Shown here on purpose. In the app it only appears on iPhone/iPad when not yet added to the Home Screen.
          </p>
        </Section>

        <Section title="Parol">
          <div className="flex justify-center rounded-[20px] bg-green py-6">
            <Parol width={100} />
          </div>
        </Section>

        <Section title="Bottom nav (inaanak)">
          <div className="overflow-hidden rounded-[18px] border-2 border-line pt-10">
            <BottomNav
              className=""
              active="/dev"
              items={[
                { href: "/dev", label: "Watch List", icon: Search },
                { href: "/dev#sightings", label: "Sightings", icon: Camera },
                { href: "/dev#family", label: "Family", icon: Users },
                { href: "/dev#badges", label: "Badges", icon: BadgeBagIcon },
              ]}
              action={{ href: "/dev#report", label: "Report a sighting", icon: Plus }}
            />
          </div>
        </Section>

        <Section title="Bottom nav (spotter)">
          <div className="overflow-hidden rounded-[18px] border-2 border-line pt-10">
            <BottomNav
              className=""
              active="/dev"
              items={[
                { href: "/dev", label: "Lookout", icon: Eye },
                { href: "/dev#sightings", label: "Sightings", icon: AlignLeft },
                { href: "/dev#family", label: "Family", icon: Users },
                { href: "/dev#me", label: "Me", icon: User },
              ]}
              action={{ href: "/dev#report", label: "Snap a sighting", icon: Camera }}
            />
          </div>
        </Section>
      </main>
    </div>
  );
}
