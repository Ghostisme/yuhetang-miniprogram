import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, sep, extname } from 'node:path'
import { assertFullText } from './ui-fit.mjs'

// Serve the real production H5 build. All APIs are local fixtures; external traffic is blocked.
const origin = 'http://127.0.0.1:5196', api = 'https://mp-admin.hetuonian.cn'
const dist = resolve('dist/member-h5'), output = resolve('backups/member-edition')
await mkdir(output, { recursive: true })
const dictionary = Object.assign({}, ...await Promise.all(['content', 'messages', 'member-messages'].map(async name => JSON.parse(await readFile(`src/i18n/${name}.json`, 'utf8')))))
const tr = (text, locale) => locale === 'zh' ? text : dictionary[text]?.[locale] || text
const profileFixture = { name: '测试会员', phone: '13900003001', phoneVerified: true, complete: true, memberVerified: true, memberGrade: '金卡', memberStoreId: 'shanghai', memberStoreName: '上海中心店', sources: ['MINIPROGRAM'], memberStatus: 'MEMBER' }
const accounts = [
  { id: 'card-a', storeName: '上海中心店', label: '会员储值卡', cardNumber: 'TEST-10001', balanceFen: 460000, source: 'KU52', validity: '2026-01-01 - 2027-01-01', version: 1, updatedAt: '2026-11-16T09:00:00+08:00' },
  { id: 'card-b', storeName: '余姚路店', label: '会员储值卡', cardNumber: 'TEST-10002', balanceFen: 220000, source: 'LOCAL', version: 1, updatedAt: '2026-11-16T09:00:00+08:00' },
]
const records = [
  { id: 'history-a', storeId: 'shanghai', storeName: '上海中心店', source: 'KU52', projectName: '历史消费项目 A', paidFen: 8800, businessAt: '2026-11-15T11:00:00+08:00', referenceNo: 'TEST-ORDER-001', publicNote: '', accountLabel: '会员储值卡', balanceAfterFen: null, status: 'RECORDED', version: 1 },
  { id: 'history-b', storeId: 'yuyao', storeName: '余姚路店', source: 'WALLET', projectName: '历史消费项目 B', paidFen: 12000, businessAt: '2026-11-14T11:00:00+08:00', referenceNo: 'TEST-ORDER-002', publicNote: '', accountLabel: '会员储值卡', balanceAfterFen: 220000, status: 'REVERSED', version: 1 },
]
const errors = [], unknown = [], checks = [], contexts = []
const browser = await chromium.launch({ channel: 'msedge', headless: true })
async function fixture(locale = 'zh', width = 390, { signedIn = true, verified = true, empty = false, expired = false, sourceOnly = false, pendingLink = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: true, hasTouch: true })
  contexts.push(context); context.setDefaultTimeout(10000)
  const state = { calls: [], profile: { ...profileFixture, phoneVerified: verified, complete: verified, ...(pendingLink ? { memberVerified: false, memberStatus: 'NON_MEMBER', memberGrade: '', memberStoreId: '', memberStoreName: '', memberLinkStatus: 'REVIEW_REQUIRED' } : {}) }, failWallet: false, expired, empty, sourceState: 'READY' }
  await context.addInitScript(({ locale, signedIn }) => {
    if (location.origin !== 'http://127.0.0.1:5196') return
    if (!localStorage.getItem('user-locale')) localStorage.setItem('user-locale', JSON.stringify({ data: locale }))
    if (signedIn && !localStorage.getItem('member-fixture-initialized')) {
      localStorage.setItem('yht-session-context', JSON.stringify({ data: 'https://mp-admin.hetuonian.cn|wechat' }))
      localStorage.setItem('yht-token', JSON.stringify({ data: 'member-fixture' }))
      localStorage.setItem('yht-login-consent', JSON.stringify({ data: JSON.stringify({ version: '2026-11-16' }) }))
      localStorage.setItem('member-fixture-initialized', 'true')
    }
  }, { locale, signedIn })
  await context.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url()), path = url.pathname
    if (url.origin === api && path.startsWith('/api/')) {
      const headers = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'authorization,content-type', 'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS' }
      const json = value => route.fulfill({ headers, json: value })
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
      state.calls.push(req.method() + ' ' + path + url.search)
      if (path === '/api/launch-status') return json({ enabled: false, revision: 2, title: {}, message: {} })
      if (!signedIn || req.headers().authorization !== 'Bearer member-fixture') { unknown.push('Unauthenticated private call: ' + path); return route.fulfill({ status: 401, headers, json: { message: '登录已失效，请重新登录。' } }) }
      if (state.expired) return route.fulfill({ status: 401, headers, json: { message: '登录已失效，请重新登录。' } })
      if (path === '/api/me/profile') {
        if (req.method() === 'PUT') state.profile.name = req.postDataJSON().name
        return json(state.profile)
      }
      if (!verified) { unknown.push('Unverified account read: ' + path); return route.abort() }
      if (path === '/api/me/member-source/refresh') return json({state: state.sourceState, enabled:true})
      if (path === '/api/me/wallets') {
        if (state.failWallet) return route.fulfill({ status: 500, headers, json: { message: '余额暂未加载' } })
        if(sourceOnly)return json({dataSource:'KU52',localMaintenanceEnabled:false,accounts:state.empty?[]:accounts.filter(a=>a.source==='KU52').map(a=>({...a,id:'ku52-'+a.id})),totalFen:state.empty?null:460000,balanceKnown:!state.empty,lookupStatus:state.empty?'SOURCE_PENDING':'AVAILABLE',balanceScope:'KU52_ONLY',sourceSync:{enabled:state.sourceState!=='NOT_CONFIGURED',state:state.sourceState,lastSuccess:state.empty?undefined:new Date().toISOString(),stale:state.sourceState!=='READY',historyComplete:false}})
        return json({ accounts: state.empty ? [] : accounts, totalFen: state.empty ? null : 680000, balanceKnown: !state.empty, lookupStatus: state.empty ? 'MEMBERSHIP_PENDING' : 'AVAILABLE', balanceScope: 'LOCAL_AND_SOURCE_CARDS', sourceSync: { enabled: false } })
      }
      if (/^\/api\/me\/wallets\/[^/]+\/entries$/.test(path)) return json({ items: [], total: 0 })
      if (path === '/api/me/wallet-service') return json({ available: false, bound: false })
      if (path === '/api/me/consumption-records') {
        const store = url.searchParams.get('storeId'), items = state.empty ? [] : records.filter(record => (!sourceOnly||record.source==='KU52')&&(!store || record.storeId === store))
        return json({ dataSource:sourceOnly?'KU52':'LOCAL',localMaintenanceEnabled:!sourceOnly,items, total: items.length, page: 1, pageSize: 20, stores: [{ id: 'shanghai', name: '上海中心店' }, { id: 'yuyao', name: '余姚路店' }], asOf: new Date().toISOString(), scope:sourceOnly?'KU52_ONLY':'RECORDED_ONLY', historyComplete: false, sourceSync: { enabled: sourceOnly, state:state.sourceState, lastSuccess:new Date().toISOString(),historyComplete:false } })
      }
      if (path.startsWith('/api/me/consumption-records/')) return json(records.find(record => record.id === path.split('/').at(-1)))
      unknown.push(req.method() + ' ' + path)
      return route.fulfill({ status: 404, headers, json: { message: 'Unexpected API blocked' } })
    }
    if (url.origin !== origin) { unknown.push(url.origin + path); return route.abort() }
    const requested = resolve(dist, '.' + path)
    assert(requested === dist || requested.startsWith(dist + sep))
    const file = extname(requested) ? requested : resolve(dist, 'index.html')
    return route.fulfill({ contentType: { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' }[extname(file)] || 'application/octet-stream', body: await readFile(file) })
  })
  const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message))
  return { page, context, state }
}
const active = (page, css = '.page') => page.locator(css).filter({ visible: true }).last()
async function visit(page, name, css) { await page.goto('about:blank'); await page.goto(origin + '/#/pages/' + name); await active(page, css).waitFor() }
async function fit(page, label) {
  await page.waitForFunction(() => {
    const element = [...document.querySelectorAll('.page')].filter(node => node.getBoundingClientRect().width > 0).at(-1)
    if (!element) return false
    const rect = element.getBoundingClientRect()
    return Math.abs(rect.left) < 1 && rect.right <= innerWidth + 1
  })
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), label + ': no horizontal overflow')
  await assertFullText(active(page), label)
}
async function checkTabs(page, locale) {
  const bar = page.locator('taro-tabbar')
  for (const text of ['会员中心', '消费记录', '我的资料']) await bar.getByText(tr(text, locale), { exact: true }).waitFor()
  const content = await active(page).innerText()
  assert(!/去预约|订阅预约|预约养护|选择项目|申请改约|特色养护|Book a visit/.test(content), 'No service-booking entry in member pages')
}
try {
  for (const locale of ['zh', 'en', 'ja']) for (const width of [320, 390, 414]) {
    const { page, context, state } = await fixture(locale, width)
    try {
      await visit(page, 'member/index', '.member-page')
      await active(page).locator('.balance-summary-amount').filter({ hasText: '6800.00' }).waitFor()
      await checkTabs(page, locale); await fit(page, locale + ' member ' + width)
      await page.screenshot({ path: resolve(output, `member-${locale}-${width}.png`) })
      await active(page).locator('.balance-summary-detail').first().click()
      await active(page, '.wallet-page').locator('.wallet-account').nth(1).waitFor()
      assert.match(await active(page).innerText(), /TEST-10001/); assert.match(await active(page).innerText(), /4600\.00/)
      await fit(page, locale + ' wallet ' + width)
      if (width === 390) await page.screenshot({ path: resolve(output, `wallet-${locale}.png`) })
      await active(page).locator('.wallet-consumption-entry').click()
      await active(page, '.consumption-page').locator('.consumption-card').nth(1).waitFor()
      await checkTabs(page, locale); await fit(page, locale + ' history ' + width)
      await active(page).locator('.consumption-card').first().click()
      await active(page).locator('.consumption-detail').waitFor()
      assert.match(await active(page).innerText(), /TEST-ORDER-001/)
      assert.equal(await active(page).getByText(tr('消费后余额', locale), { exact: true }).count(), 0, 'Source history never invents an account balance')
      await fit(page, locale + ' history detail ' + width)
      await active(page).locator('.consumption-back').click()
      await active(page).locator('.consumption-card').nth(1).click()
      await active(page).locator('.consumption-detail.is-reversed').waitFor()
      await fit(page, locale + ' reversed detail ' + width)
      if (width === 390) await page.screenshot({ path: resolve(output, `history-${locale}.png`) })
      await page.locator('taro-tabbar').getByText(tr('我的资料', locale), { exact: true }).click()
      await active(page, '.profile-page').locator('.profile-card-title').filter({ hasText: profileFixture.name }).waitFor()
      assert(!/预约/.test(await active(page).innerText()), 'Profile does not advertise cross-store booking')
      await fit(page, locale + ' profile ' + width)
      await active(page).getByText(tr('隐私说明', locale), { exact: true }).click()
      await active(page, '.legal-page').getByText(tr('会员数据查询', locale), { exact: true }).waitFor()
      await fit(page, locale + ' legal ' + width)
      assert(!state.calls.some(call => /\/appointments|\/chats|\/site|\/stores|\/payment/.test(call)), 'Only member APIs are requested')
      checks.push(`${locale}/${width}: 3 translated tabs, two cards, wallet/history tab navigation, source/reversed receipt details, profile and privacy, complete labels`)
    } finally { await context.close() }
  }
  for (const locale of ['zh', 'en', 'ja']) {
    const { page, context, state } = await fixture(locale, 320, { signedIn: false })
    try {
      await visit(page, 'member/index', '.member-page')
      await checkTabs(page, locale); await fit(page, locale + ' guest home')
      await active(page).locator('.member-sign-in').click()
      await active(page, '.login-page').locator('.login-hero-submit').waitFor()
      assert.match(await active(page).innerText(), new RegExp(tr('您的会员资料', locale)))
      await active(page).locator('.login-hero-submit').click()
      await active(page).locator('.login-error').waitFor()
      await fit(page, locale + ' guest consent')
      await page.screenshot({ path: resolve(output, `guest-login-${locale}.png`) })
      assert(!state.calls.some(call => call.includes('/api/me/')), 'Guests never query personal data')
      await active(page).locator('.login-hero-browse').click()
      await active(page, '.member-page').waitFor()
      checks.push(`${locale}/320: public member introduction, explicit sign-in, required consent, no personal reads and correct return route`)
    } finally { await context.close() }
  }
  {
    const { page, context, state } = await fixture('zh', 390, { verified: false })
    try {
      await visit(page, 'member/index', '.member-page')
      await active(page).locator('.profile-card-form').waitFor()
      assert(!state.calls.some(call => call.includes('/wallets') || call.includes('/consumption-records')))
      assert.match(await active(page).innerText(), /会员档案匹配与查询/)
      checks.push('No balance/history reads before separate phone authorization; profile consent matches membership purpose')
    } finally { await context.close() }
  }
  for (const locale of ['zh', 'en', 'ja']) for (const width of [320, 390]) {
    const { page, context, state } = await fixture(locale, width, { pendingLink: true })
    try {
      await visit(page, 'profile/index', '.profile-page')
      const badge = active(page).locator('.profile-member.is-pending')
      await badge.getByText(tr('会员关联待核实', locale), { exact: true }).waitFor()
      await active(page).getByText(tr('手机号已授权，会员档案仍待核实。请向门店提供完整会员号或卡号，不代表您不是会员或余额为零。', locale), { exact: true }).waitFor()
      assert(await badge.evaluate(node => node.scrollWidth <= node.clientWidth + 1 && node.scrollHeight <= node.clientHeight + 1), 'Pending member badge wraps without truncation')
      const boxes = await active(page).locator('.profile-card-header').evaluate(node => {
        const name = node.querySelector('.profile-card-title').getBoundingClientRect(), badge = node.querySelector('.profile-member').getBoundingClientRect()
        return { nameRight: name.right, badgeLeft: badge.left }
      })
      assert(boxes.nameRight <= boxes.badgeLeft, 'Pending badge does not overlap the customer name')
      await fit(page, `${locale}/${width} pending membership`)
      await page.screenshot({ path: resolve(output, `pending-link-${locale}-${width}.png`) })
      assert(!state.calls.some(call => /\/wallets|\/consumption-records/.test(call)), 'Pending profile page does not fetch financial data')
      state.profile = { ...profileFixture, memberLinkStatus: 'LINKED' }
      await visit(page, 'profile/index', '.profile-page')
      await active(page).locator('.profile-member.is-member').waitFor()
      assert.equal(await active(page).locator('.profile-member.is-pending').count(), 0)
      checks.push(`${locale}/${width}: pending membership is not shown as non-member or zero; badge wraps, no financial reads, re-entry reflects the confirmed link`)
    } finally { await context.close() }
  }
  {
    const { page, context } = await fixture('zh', 390, { empty: true })
    try {
      await visit(page, 'wallet/index', '.wallet-page')
      await active(page).getByText('会员资料待核实', { exact: true }).waitFor()
      assert.equal(await active(page).locator('.wallet-amount').count(), 0)
      checks.push('An unmigrated account is labelled pending instead of displaying a zero balance')
    } finally { await context.close() }
  }
  {
    const { page, context, state } = await fixture()
    try {
      await visit(page, 'wallet/index', '.wallet-page')
      await active(page).locator('.wallet-account').nth(1).waitFor()
      state.failWallet = true
      await active(page).locator('.wallet-refresh').click()
      await active(page).locator('.wallet-balance-error').waitFor()
      assert.equal(await active(page).locator('.wallet-account').count(), 2)
      state.failWallet = false
      await active(page).locator('.wallet-refresh').click()
      await active(page).locator('.wallet-balance-error').waitFor({ state: 'detached' })
      checks.push('Failed balance refresh retains the last result; retry recovers without fabricating a value')
    } finally { await context.close() }
  }
  {
    const { page, context } = await fixture('zh', 390, { expired: true })
    try {
      await visit(page, 'member/index', '.member-page')
      await active(page).locator('.member-sign-in').waitFor()
      assert.equal(await active(page).locator('.balance-summary-amount').count(), 0)
      checks.push('Expired login clears personal data and returns to the public member view')
    } finally { await context.close() }
  }
  for (const locale of ['zh','en','ja']) {
    const {page,context,state}=await fixture(locale,320,{sourceOnly:true})
    try {
      await visit(page,'wallet/index','.wallet-page')
      await active(page).locator('.wallet-amount').filter({hasText:'4600.00'}).waitFor()
      assert.equal(await active(page).locator('.wallet-account').count(),1)
      await active(page).getByText(tr('仅显示酷鼠同步的储值卡，不叠加本地账本余额。',locale),{exact:true}).waitFor()
      await Promise.all([page.waitForResponse(response=>new URL(response.url()).pathname==='/api/me/wallets'),active(page).locator('.wallet-refresh').click()])
      assert(state.calls.includes('POST /api/me/member-source/refresh'))
      await fit(page,locale+' source wallet')
      state.empty=true;state.sourceState='NOT_CONFIGURED'
      await active(page).locator('.wallet-refresh').click()
      await active(page).getByText(tr('酷鼠查询尚未连接，请联系门店核对；暂未查到不代表余额为零。',locale),{exact:true}).waitFor()
      assert.equal(await active(page).locator('.wallet-amount').count(),0)
      await fit(page,locale+' missing source')
      await page.screenshot({path:resolve(output,`ku52-missing-${locale}.png`)})
      state.empty=false;state.sourceState='READY'
      await visit(page,'consumption/index','.consumption-page')
      await active(page).locator('.consumption-card').waitFor()
      assert.equal(await active(page).locator('.consumption-card').count(),1)
      await active(page).getByText(tr('消费记录来自酷鼠，日期和门店仅筛选已同步记录；未展示不代表没有消费。',locale),{exact:true}).waitFor()
      await fit(page,locale+' source history')
      await page.screenshot({path:resolve(output,`ku52-history-${locale}.png`)})
      checks.push(`${locale}/320: source-only card and history, force-refresh endpoint, untranslated fallback absent, missing source never shown as zero`)
    } finally {await context.close()}
  }
  assert.deepEqual(errors, []); assert.deepEqual(unknown, [])
  const report = { status: 'passed', checkedAt: new Date().toISOString(), edition: 'member', liveApisUsed: false, realMessagesSent: false, realPaymentsUsed: false, checks, errors, unknown }
  await writeFile(resolve(output, 'result.json'), JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, null, 2))
} finally { for (const context of contexts) await context.close(); await browser.close() }
