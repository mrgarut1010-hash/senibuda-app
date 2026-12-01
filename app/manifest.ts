import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Konsol Konservatori — Seni Musik',
    short_name: 'Seni Musik',
    description: 'Sistem nilai, absensi, dan perangkat ajar Seni Musik Kelas IX SMPN Unggulan Sindang.',
    start_url: '/',
    display: 'standalone',
    background_color: '#120b26',
    theme_color: '#120b26',
    icons: [
      {
        src: '/icon',
        sizes: 'any',
        type: 'image/png',
        purpose: 'any', // ✅ String tunggal
      },
      {
        src: '/icon',
        sizes: 'any',
        type: 'image/png',
        purpose: 'maskable', // ✅ String tunggal, entri terpisah
      },
      {
        src: '/apple-icon',
        sizes: 'any',
        type: 'image/png',
      },
    ],
  }
}