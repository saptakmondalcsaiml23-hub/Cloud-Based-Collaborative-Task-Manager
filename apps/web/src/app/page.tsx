import Link from "next/link";

const featureCards = [
  {
    title: "Shared workspaces",
    description: "Organize delivery streams by team, client, or project with a clean collaboration boundary."
  },
  {
    title: "Live task movement",
    description: "Track status changes in real time as tasks move from backlog to execution to done."
  },
  {
    title: "Cloud-ready stack",
    description: "Deploy the frontend and API separately, connect to managed PostgreSQL, and automate with GitHub Actions."
  }
];

export default function HomePage() {
  return (
    <main className="space-y-10 py-10">
      <section className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-accentDark">Cloud collaborative delivery</p>
          <h1 className="mt-4 max-w-3xl text-5xl font-semibold leading-tight text-ink sm:text-6xl">
            A mini Jira or Trello for teams that need momentum, visibility, and live updates.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-ink/70">
            Built with Next.js, Express, PostgreSQL, and Socket.IO, this project gives teams shared workspaces,
            authenticated access, task assignment, activity logs, and a clean path to cloud deployment.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link className="rounded-full bg-ink px-6 py-3 text-sm font-medium text-canvas" href="/register">
              Create account
            </Link>
            <Link className="rounded-full border border-ink/15 bg-white/60 px-6 py-3 text-sm font-medium text-ink" href="/login">
              Sign in
            </Link>
          </div>
        </div>

        <div className="rounded-[2rem] border border-ink/10 bg-white/80 p-6 shadow-panel backdrop-blur">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-3xl bg-fog p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-ink/45">Todo</p>
              <p className="mt-4 text-4xl font-semibold text-ink">12</p>
            </div>
            <div className="rounded-3xl bg-gold/30 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-ink/45">In progress</p>
              <p className="mt-4 text-4xl font-semibold text-ink">7</p>
            </div>
            <div className="rounded-3xl bg-pine/15 p-4">
              <p className="text-xs uppercase tracking-[0.2em] text-ink/45">Done</p>
              <p className="mt-4 text-4xl font-semibold text-ink">21</p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <div className="rounded-3xl border border-ink/10 bg-canvas px-4 py-4">
              <p className="font-medium text-ink">Finalize workspace permissions</p>
              <p className="mt-1 text-sm text-ink/60">Assigned to Priya • Due today</p>
            </div>
            <div className="rounded-3xl border border-ink/10 bg-canvas px-4 py-4">
              <p className="font-medium text-ink">Connect production database</p>
              <p className="mt-1 text-sm text-ink/60">Assigned to David • Due tomorrow</p>
            </div>
            <div className="rounded-3xl border border-dashed border-ink/15 px-4 py-4 text-sm text-ink/55">
              Activity log: Megan moved “Deploy API service” to done.
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {featureCards.map((feature) => (
          <article className="rounded-[2rem] border border-ink/10 bg-white/75 p-6 shadow-panel backdrop-blur" key={feature.title}>
            <h2 className="text-2xl font-semibold text-ink">{feature.title}</h2>
            <p className="mt-3 text-sm leading-6 text-ink/68">{feature.description}</p>
          </article>
        ))}
      </section>
    </main>
  );
}