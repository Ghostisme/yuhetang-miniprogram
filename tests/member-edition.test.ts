import assert from 'node:assert/strict'
import test from 'node:test'
import { clientReturnTarget, clientTabPage, memberRequestAllowed } from '../src/utils/client-edition'

test('member sign-in rejects old booking and catalogue return links, including encoded and external targets', () => {
  for (const value of [undefined, '/pages/orders/index?id=old', '/pages/booking/index?storeId=shanghai', '/pages/catalog/index', '/pages/stores/index', '/pages/chat/index', 'https://example.com', '%2Fpages%2Fbooking%2Findex']) {
    assert.equal(clientReturnTarget(value, true), '/pages/member/index')
  }
  assert.equal(clientReturnTarget('/pages/wallet/index?accountId=mine', true), '/pages/wallet/index?accountId=mine')
  assert.equal(clientReturnTarget('/pages/consumption/index', true), '/pages/consumption/index')
  assert.equal(clientReturnTarget('/pages/booking/index', false), '/pages/booking/index')
})

test('member navigation switches native tabs for history and profile while balance remains a detail page', () => {
  assert.equal(clientTabPage('/pages/consumption/index?page=2', true), true)
  assert.equal(clientTabPage('/pages/profile/index', true), true)
  assert.equal(clientTabPage('/pages/wallet/index', true), false)
  assert.equal(clientTabPage('/pages/orders/index', true), false)
  assert.equal(clientTabPage('/pages/consumption/index', false), false)
})

test('member requests allow real phone verification and personal account reads, but never service booking or money operations', () => {
  for (const [path, method] of [
    ['/api/auth/wechat', 'POST'], ['/api/me/profile/phone', 'POST'], ['/api/me/profile', 'PUT'],
    ['/api/me/wallets', 'GET'], ['/api/me/wallets/card-1/entries?page=2', 'GET'],
    ['/api/me/consumption-records?storeId=shanghai&page=2', 'GET'], ['/api/me/consumption-records/transaction-1', 'GET'],
  ]) assert.equal(memberRequestAllowed(path, method), true, method + ' ' + path)
  for (const [path, method] of [
    ['/api/site', 'GET'], ['/api/stores/shanghai/services', 'GET'], ['/api/appointments', 'POST'],
    ['/api/me/appointments', 'GET'], ['/api/me/appointments/old/cancel', 'POST'],
    ['/api/me/chats', 'POST'], ['/api/me/wallets/card-1/entries', 'POST'],
    ['/api/me/appointments/old/payment/start', 'POST'], ['/api/admin/customers', 'GET'],
    ['/api/auth/dev-customer', 'POST'], ['/api/me/profile/phone', 'GET'], ['/api/me/consumption-records/transaction-1', 'DELETE'],
  ]) assert.equal(memberRequestAllowed(path, method), false, method + ' ' + path)
})

// A source refresh requests a read-only sync; it must not enable money writes.
test('member edition allows read-only source refresh but not local ledger writes', () => {
  assert.equal(memberRequestAllowed('/api/me/member-source/refresh', 'POST'), true)
  assert.equal(memberRequestAllowed('/api/me/member-source/refresh', 'PUT'), false)
  assert.equal(memberRequestAllowed('/api/me/wallets/test/entries', 'POST'), false)
})
