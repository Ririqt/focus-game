import type { ReactNode } from 'react'

export function Shell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-slate-950 px-6 py-12 text-slate-100">
      <div className="flex w-full max-w-md flex-col items-center gap-8 text-center">
        <h1 className="text-lg text-slate-300">{title}</h1>
        {children}
      </div>
    </main>
  )
}
