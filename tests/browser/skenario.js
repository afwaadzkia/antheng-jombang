// Hanya disisipkan oleh server uji lokal. Tidak berinteraksi dengan akun staf atau aplikasi pesan.
const find = selector => document.querySelector(selector)
const title = () => find('#sheet-title')?.textContent
async function waitFor(check, message) {
  for (let i = 0; i < 100; i++) {
    if (check()) return
    await new Promise(resolve => setTimeout(resolve, 40))
  }
  throw new Error(message)
}

try {
  await waitFor(() => find('.seat-filters'), 'Panel kondisi belum muncul')
  const roof = () => find('[aria-label="Jenis tempat"]')
  const status = () => find('[aria-label="Saring kondisi"]')
  const count = () => document.querySelectorAll('.condition-list button').length
  if (roof().value !== 'Beratap' || count() !== 4) throw new Error('Filter awal salah')
  status().value = 'open'
  status().dispatchEvent(new Event('change', { bubbles: true }))
  await waitFor(() => count() === 2 && find('.seat-reading small')?.textContent.includes('Hingga'), 'Laporan aktif tidak sesuai')
  find('.condition-question .pill').click()
  await waitFor(() => title() === 'Tanya tempat', 'Pertanyaan tidak muncul')
  find('.sheet-head button').click()
  await waitFor(() => title() === 'Kondisi tempat', 'Tidak kembali ke kondisi')
  if (roof().value !== 'Beratap' || status().value !== 'open' || count() !== 2) throw new Error('Filter hilang')

  location.hash = '#ngopi/v3/selasar/4/20000/campur/es-kopsu-es-kopsu-antheng~2~3.unjukan-es-dawet-antheng~2~c.cemilan-mendoan~2'
  await waitFor(() => find('.split-preview'), 'Patungan belum siap')
  if (!find('.budget').textContent.includes('2 orang lewat bujet')) throw new Error('Peringatan hilang')
  find('.split-preview').click()
  await waitFor(() => find('.plan-total').textContent.includes('19.500'), 'Bagi rata keliru')
  if (!find('.plan-total').textContent.includes('78.000') || find('.budget strong')) throw new Error('Total berubah')
  document.body.dataset.hasil = 'lulus'
} catch (error) {
  document.body.dataset.hasil = error.message
}
