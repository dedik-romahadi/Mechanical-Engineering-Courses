// pintasan.js — deck bisa dipasang sebagai aplikasi Chrome/Edge: pintasan di Desktop dan Start Menu, jendela tanpa baris alamat.
// Pendengarnya dipasang lebih dulu, baru tautan manifest, supaya tawaran pasang dari browser tidak terlewat.
import { ref } from 'vue'

export const tawaran = ref(null)
export const terpasang = ref(false)

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); tawaran.value = e })
  window.addEventListener('appinstalled', () => { tawaran.value = null; terpasang.value = true })
  const t = document.createElement('link')
  t.rel = 'manifest'
  t.href = import.meta.env.BASE_URL + 'manifest.webmanifest'
  document.head.appendChild(t)
}
