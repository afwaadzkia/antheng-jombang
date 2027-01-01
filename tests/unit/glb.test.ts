import assert from 'node:assert/strict'
import test from 'node:test'
import { gzipSync } from 'node:zlib'
import { setTimeout as wait } from 'node:timers/promises'
import { fetchGlb } from '../../src/features/scene/glb.ts'

const url = 'https://example.test/venue.glb'
const model = new Uint8Array(new Uint32Array([0x46546c67, 2, 24, 4, 0x4e4f534a, 0x20207d7b]).buffer)

test('Berkas terkompresi atau hasil dekompresi server cukup sekali diunduh', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => new Response(gzipSync(model)))
  assert.deepEqual(new Uint8Array(await fetchGlb(url, true, false)), model)
  request.mock.mockImplementation(async () => new Response(model))
  assert.deepEqual(new Uint8Array(await fetchGlb(url, true, false)), model)
  assert.equal(request.mock.callCount(), 2)
})

test('Unduhan macet di header atau di tengah isi memakai sinyal baru untuk GLB asli', async t => {
  let stalled: AbortSignal | undefined
  let body = false
  const request = t.mock.method(globalThis, 'fetch', async (src: string, init: RequestInit) => {
    if (src === url) {
      assert.ok(stalled?.aborted)
      assert.notEqual(init.signal, stalled)
      assert.equal(init.signal?.aborted, false)
      return new Response(model)
    }
    stalled = init.signal!
    if (body) return new Response(new ReadableStream({ start(c) { c.enqueue(model.slice(0, 8)) } }))
    return new Promise<Response>((_, reject) => {
      init.signal!.addEventListener('abort', () => reject(init.signal!.reason), { once: true })
    })
  })
  for (const midstream of [false, true]) {
    body = midstream
    assert.deepEqual(new Uint8Array(await fetchGlb(url, true, false, 45)), model)
  }
  assert.equal(request.mock.callCount(), 4)
})

test('Selama data terus masuk, durasi keseluruhan boleh melebihi batas jeda', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => new Response(new ReadableStream({
    async start(c) {
      for (let i = 0; i < model.length; i += 4) {
        await wait(35)
        c.enqueue(model.slice(i, i + 4))
      }
      c.close()
    },
  })))
  assert.deepEqual(new Uint8Array(await fetchGlb(url, true, false, 150)), model)
  assert.equal(request.mock.callCount(), 1)
})

test('Pramuat gagal tidak mengambil cadangan besar dan GLB terpotong ditolak', async t => {
  const request = t.mock.method(globalThis, 'fetch', async () => new Response(model.slice(0, -1)))
  await assert.rejects(fetchGlb(url, true, true), /tidak valid/)
  assert.equal(request.mock.callCount(), 1)
  await assert.rejects(fetchGlb(url, true, false), /tidak valid/)
  assert.equal(request.mock.callCount(), 3)
})
