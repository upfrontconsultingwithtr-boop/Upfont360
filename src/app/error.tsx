'use client'

type AppErrorProps = {
  error: Error & { digest?: string }
  reset: () => void
}

export default function AppError({ reset }: AppErrorProps) {
  return (
    <main role="alert" className="mx-auto flex min-h-screen max-w-lg flex-col items-start justify-center gap-4 p-6 text-studio-text">
      <p className="text-sm font-semibold uppercase tracking-widest text-studio-accent">Upfront 360°</p>
      <h1 className="text-3xl font-bold">This room didn’t finish loading.</h1>
      <p className="text-studio-muted">Reloading could discard an unsaved recording. Try the room again or return to the Command Hub.</p>
      <div className="flex flex-wrap gap-3">
        <button className="rounded-lg border border-studio-border px-4 py-2" onClick={reset}>Try this room again</button>
        <a className="rounded-lg border border-studio-border px-4 py-2" href="/">Command Hub</a>
      </div>
    </main>
  )
}
