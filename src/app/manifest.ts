import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Cemani Motor Sport (Demo) - Katalog & Pembukuan',
    short_name: 'Cemani Demo',
    description:
      'Demo interaktif katalog stok dan pembukuan showroom kendaraan Cemani Motor Sport oleh Cemani Tech.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0f172a',
    theme_color: '#eab308',
    icons: [
      {
        src: '/image_6caf49b0.jpg',
        sizes: '512x512',
        type: 'image/jpeg',
      },
    ],
  };
}
