export const slug = location.pathname.match(/^\/h\/([a-z0-9-]+)\/?$/)?.[1] || 'palm-court'
export const base = '/h/' + slug + '/'
export const apiRoot = '/api/' + slug + '/v1/'
export async function logout() {
  await fetch(apiRoot + 'logout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  })
  location.assign(base + (location.search.includes('guest') ? '?guest=1' : ''))
}
