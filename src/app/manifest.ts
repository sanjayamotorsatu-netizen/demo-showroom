import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sanjaya Motor Sport - Katalog & Stok',
    short_name: 'Sanjaya Motor',
    description: 'Katalog stok motor bekas berkualitas Sanjaya Motor Sport.',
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
