import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve, posix } from 'node:path'

const output = resolve(process.env.TARO_APP_OUTPUT_ROOT || 'dist/member-weapp')
const app = JSON.parse(await readFile(resolve(output, 'app.json'), 'utf8'))
const expected = ['pages/member/index', 'pages/consumption/index', 'pages/profile/index', 'pages/wallet/index', 'pages/login/index', 'pages/legal/index']
assert.deepEqual(app.pages, expected, 'Member build must contain only the published six pages')
assert.equal(app.subPackages?.length || app.subpackages?.length || 0, 0)
assert.deepEqual(app.tabBar.list.map(item => item.pagePath), expected.slice(0, 3))
for (const item of app.tabBar.list) for (const icon of [item.iconPath, item.selectedIconPath]) assert((await readFile(resolve(output, icon))).length > 0)
const hashes = {}, pending = ['']
while (pending.length) {
  const directory = pending.pop()
  for (const entry of await readdir(resolve(output, directory), { withFileTypes: true })) {
    const name = posix.join(directory, entry.name)
    if (entry.isDirectory()) pending.push(name)
    else {
      assert(!/^pages\/(home|catalog|stores|contact|orders|booking|chat|store-detail)\//.test(name), 'Unpublished page in package: ' + name)
      hashes[name] = createHash('sha256').update(await readFile(resolve(output, name))).digest('hex')
    }
  }
}
await mkdir('backups/member-edition', { recursive: true })
await writeFile('backups/member-edition/build.json', JSON.stringify({ status: 'passed', edition: 'member', pages: app.pages, tabs: app.tabBar.list, files: hashes, checkedAt: new Date().toISOString() }, null, 2) + '\n')
console.log('会员首发包范围检查通过：6 个页面、3 个菜单；未打包养护、门店项目、预约、客服对话或支付页面。')
