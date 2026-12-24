// Which of the sites an address belongs to, if any: the site itself or one of its subdomains.
export function siteOf(url: string, sites: string[]) {
  if (!URL.canParse(url)) return undefined
  const { protocol, hostname } = new URL(url)
  if (!['http:', 'https:'].includes(protocol)) return undefined
  const host = hostname.replace(/\.$/, '')
  return sites.find((site) => host === site || host.endsWith(`.${site}`))
}

// "https://www.Example.com/page" and "example.com" are the same site.
export function cleanSite(typed: string) {
  const text = typed.trim()
  const url = text.includes('://') ? text : `https://${text}`
  if (!URL.canParse(url)) return undefined
  const host = new URL(url).hostname.replace(/^www\./, '')
  return host.includes('.') ? host : undefined
}
