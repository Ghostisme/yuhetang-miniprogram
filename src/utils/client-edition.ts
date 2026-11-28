export const memberEdition = typeof MEMBER_EDITION !== 'undefined' && MEMBER_EDITION
export const memberHome = '/pages/member/index'

const memberPages = ['member', 'wallet', 'consumption', 'profile']
const fullPages = ['home', 'catalog', 'stores', 'contact', 'orders', 'booking', 'chat', 'store-detail', 'profile', 'wallet', 'consumption']

export function clientReturnTarget(value: string | undefined, member = memberEdition): string {
  const fallback = member ? memberHome : '/pages/orders/index'
  if (!value || value.length > 1500 || /[\r\n#\\]/.test(value)) return fallback
  const path = value.split('?')[0]
  return (member ? memberPages : fullPages).some(page => path === `/pages/${page}/index`) ? value : fallback
}

export function clientTabPage(value: string, member = memberEdition): boolean {
  return (member ? ['member', 'consumption', 'profile'] : ['home', 'catalog', 'stores', 'contact', 'orders'])
    .some(page => value.split('?')[0] === `/pages/${page}/index`)
}

// Constrain the member build to its published product scope before any HTTP is sent.
// This is a build constant, independent of reviewer identity, time, IP or remote settings.
export function memberRequestAllowed(path: string, method = 'GET'): boolean {
  const route = path.split('?')[0]
  if (method === 'GET') return ['/api/launch-status', '/api/runtime', '/api/me/profile', '/api/me/wallets', '/api/me/wallet-service', '/api/me/consumption-records'].includes(route)
    || /^\/api\/me\/wallets\/[^/]+\/entries$/.test(route)
    || /^\/api\/me\/consumption-records\/[^/]+$/.test(route)
  if (method === 'PUT') return route === '/api/me/profile'
  if (method === 'POST') return ['/api/auth/wechat', '/api/me/profile/phone', '/api/me/wallet-service/code', '/api/me/member-source/refresh'].includes(route)
  return method === 'DELETE' && route === '/api/me/wallet-service'
}
