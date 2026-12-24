import { useEffect, useState, type FormEvent } from 'react'
import { cleanSite } from '../sites'
import { loadSites, saveSites } from '../storage'
import { FIELD, SMALL } from './styles'

export function SiteList() {
  const [sites, setSites] = useState<string[]>()
  const [typed, setTyped] = useState('')
  const [problem, setProblem] = useState('')

  useEffect(() => void loadSites().then(setSites), [])
  if (!sites) return null

  function change(next: string[]) {
    setSites(next)
    void saveSites(next)
  }

  function add(event: FormEvent) {
    event.preventDefault()
    const site = cleanSite(typed)
    if (!site) return setProblem('Type a site, such as example.com.')
    if (!sites!.includes(site)) change([...sites!, site])
    setTyped('')
    setProblem('')
  }

  return (
    <details className="w-full text-sm text-slate-400">
      <summary className="cursor-pointer text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300">
        {`Blocked sites (${sites.length})`}
      </summary>
      <ul className="mt-4 divide-y divide-slate-800">
        {sites.map((site) => (
          <li key={site} className="flex items-center justify-between gap-3 py-2">
            <span className="min-w-0 text-slate-200 wrap-break-word">{site}</span>
            <button
              type="button"
              aria-label={`Remove ${site}`}
              onClick={() => change(sites.filter((other) => other !== site))}
              className={SMALL}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-4 flex gap-3">
        <input
          type="text"
          aria-label="Site to block"
          placeholder="example.com"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          className={`${FIELD} min-w-0`}
        />
        <button type="submit" className={SMALL}>
          Add
        </button>
      </form>
      <p role="status" className="mt-2 text-amber-200">
        {problem}
      </p>
    </details>
  )
}
