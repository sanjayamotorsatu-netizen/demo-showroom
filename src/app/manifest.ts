import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sanjaya Motor Satu - Katalog & Stok',
    short_name: 'Sanjaya Motor',
    description: 'Katalog stok motor bekas berkualitas dan terpercaya Sanjaya Motor Satu.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#dc2626',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
