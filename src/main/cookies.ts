import { session } from 'electron'
import { parse } from 'tldts'
import type { CookieEvent } from '../shared/ipcEvents'

// `resource` is either a full URL or a cookie domain (which may have a leading dot).
export function isFirstParty(resource: string, pageUrl: string): boolean {
  try {
    const page = parse(pageUrl, { allowPrivateDomains: false })
    const res = parse(resource.replace(/^\./, ''), { allowPrivateDomains: false })
    if (page.domain && res.domain) return page.domain === res.domain
    // IPs and localhost have no registrable domain, so they must match exactly.
    return !!page.hostname && page.hostname === res.hostname
  } catch { return false }
}

export function electronCookieToEvent(cookie: Electron.Cookie, pageUrl: string): CookieEvent {
  const size = Buffer.byteLength(cookie.name + '=' + cookie.value, 'utf8')
  return {
    id: cookie.name + '@' + (cookie.domain ?? ''),
    name: cookie.name,
    value: cookie.value,
    domain: cookie.domain ?? '',
    path: cookie.path ?? '/',
    secure: cookie.secure ?? false,
    httpOnly: cookie.httpOnly ?? false,
    sameSite: cookie.sameSite as CookieEvent['sameSite'],
    expirationDate: cookie.expirationDate,
    firstParty: isFirstParty(cookie.domain ?? '', pageUrl),
    session: cookie.session ?? true,
    size
  }
}

export async function getSnapshotForUrl(pageUrl: string): Promise<CookieEvent[]> {
  const ses = session.defaultSession
  const cookies = await ses.cookies.get({ url: pageUrl })
  return cookies.map(c => electronCookieToEvent(c, pageUrl))
}