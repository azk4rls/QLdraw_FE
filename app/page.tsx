import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Mascot } from "@/components/mascot/mascot";
import { ComicBurst } from "@/components/comic/comic-burst";
import { HandDrawn } from "@/components/comic/hand-drawn";
import {
  ArrowRight,
  Search,
  Clock,
  FlaskConical,
  BookOpen,
  GitBranch,
  Users,
  PencilRuler,
  Zap,
} from "lucide-react";

const FEATURES = [
  {
    icon: PencilRuler,
    title: "A real canvas",
    body: "Draw your schema like a diagram, not a form. Drag tables, connect relations, pin notes, split your data into chapters.",
  },
  {
    icon: Search,
    title: "Schema Detective",
    body: "QLdraw the fox sniffs out duplicate columns, missing primary keys, orphan relations and type mismatches — then fixes them with one click.",
  },
  {
    icon: Clock,
    title: "Time Machine",
    body: "Every change is a version. Diff any two snapshots, read what changed, and rewind with a single keystroke.",
  },
  {
    icon: FlaskConical,
    title: "Data Lab",
    body: "Build realistic fixture rows in SQL and preview them live. Your design reads like a story before it ships.",
  },
  {
    icon: BookOpen,
    title: "Schema Story",
    body: "Chapters, steps and focus highlighting that walk a newcomer through how a schema actually works.",
  },
  {
    icon: GitBranch,
    title: "SQL import & export",
    body: "Paste CREATE TABLE statements to get a diagram, or ship your diagram back out as clean PostgreSQL, MySQL or SQLite.",
  },
];

const TICKER = [
  "PostgreSQL",
  "MySQL",
  "SQLite",
  "Composite keys",
  "Many-to-many",
  "Check constraints",
  "Views",
  "Revisions",
  "Cursors",
  "SQL fixtures",
];

export default function Home() {
  return (
    <div className="flex flex-col">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-6">
          <span className="inline-flex items-center gap-2 font-display text-lg font-semibold">
            <Mascot mood="happy" className="size-7 text-ql-accent" />
            QL<span className="text-ql-accent">draw</span>
          </span>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground sm:flex">
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#detective" className="hover:text-foreground">Schema Detective</a>
            <a href="#story" className="hover:text-foreground">Schema Story</a>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" render={<Link href="/sign-in" />}>
              Sign in
            </Button>
            <Button size="sm" render={<Link href="/sign-up" />}>
              Start drawing
              <ArrowRight />
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="ql-grid relative overflow-hidden">
          <div className="mx-auto flex max-w-6xl flex-col items-center px-6 pt-24 pb-20 text-center">
            <ComicBurst label="New release" className="mb-6">
              v0.1 — the case of the missing index is solved
            </ComicBurst>
            <h1 className="max-w-3xl text-balance text-4xl font-bold tracking-tight sm:text-6xl">
              Design databases.{" "}
              <span className="text-ql-accent">Tell their story.</span>
            </h1>
            <HandDrawn className="mt-2 w-64 text-ql-accent sm:w-80" />
            <p className="mt-6 max-w-2xl text-balance text-lg text-muted-foreground">
              QLdraw is a canvas-first database design tool. Draw the schema,
              let a detective review it, rewind any mistake, and turn the result
              into a story your whole team can follow.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" render={<Link href="/sign-up" />}>
                Open the studio
                <ArrowRight />
              </Button>
              <Button size="lg" variant="outline" render={<Link href="/sign-in" />}>
                Explore the sample case
              </Button>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Mock data included — sign in with any email to browse an e-commerce schema.
            </p>
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center gap-8 pb-4 text-ql-ink/30">
            {TICKER.map((t) => (
              <span key={t} className="font-display text-xs font-semibold tracking-wide whitespace-nowrap uppercase">
                {t}
              </span>
            ))}
          </div>
        </section>

        <section id="detective" className="border-t border-border/60">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-20 md:grid-cols-2">
            <div className="space-y-5">
              <p className="text-[0.72rem] font-bold tracking-[0.12em] text-ql-accent uppercase">
                Meet QLdraw, the detective
              </p>
              <h2 className="text-balance text-3xl font-bold tracking-tight">
                A mascot that reads your schema out loud
              </h2>
              <p className="max-w-prose text-muted-foreground">
                Every issue comes with a human-readable explanation and a
                one-click fix. No more guessing which table is missing a primary
                key or why that join looks wrong.
              </p>
              <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-4">
                <Mascot mood="thinking" className="size-14 shrink-0 text-ql-accent" />
                <div className="text-sm">
                  <p className="font-medium">Schema Detective</p>
                  <p className="mt-1 text-muted-foreground">
                    “The relation to <code>users</code> targets columns that
                    aren&apos;t unique. Want me to point the key at the right index?”
                  </p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {["Duplicate table names", "Missing primary keys", "Orphan foreign keys", "Type mismatches", "Empty enums", "Relation cycles"].map((c) => (
                <div key={c} className="comic-border bg-card px-3 py-2.5">
                  <Search className="mb-1 size-4 text-ql-signal" />
                  {c}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="border-t border-border/60 bg-muted/30">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <h2 className="text-center text-3xl font-bold tracking-tight">
              Everything a schema needs to be understood
            </h2>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title} className="rounded-xl border border-border bg-card p-5 transition-colors hover:border-ql-accent/40">
                  <f.icon className="size-5 text-ql-accent" />
                  <h3 className="mt-3 font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="story" className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-6 py-20">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-[0.72rem] font-bold tracking-[0.12em] text-ql-accent uppercase">
                Schema Story
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">
                A guided tour, not a wall of tables
              </h2>
              <p className="mt-3 text-muted-foreground">
                Mark chapters and steps, then present them with focus
                highlighting that traces a customer from first visit to final
                order.
              </p>
            </div>
            <div className="mx-auto mt-10 flex max-w-2xl items-start gap-4 rounded-xl border border-border bg-card p-5">
              <Users className="mt-1 size-5 shrink-0 text-ql-accent" />
              <div className="text-sm">
                <p className="font-medium">Step 1 — A customer arrives</p>
                <p className="mt-1 text-muted-foreground">
                  <code>users</code> is the root of the storefront. Orders hang
                  off users, order items hang off orders, and payments close the
                  loop.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-2 font-display text-base font-semibold text-foreground">
            <Zap className="size-4 text-ql-signal" />
            QLdraw
          </span>
          <span>Canvas-first database design, with a detective on staff.</span>
          <Link href="/dashboard" className="inline-flex items-center gap-1 hover:text-foreground">
            Dashboard <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </footer>
    </div>
  );
}
