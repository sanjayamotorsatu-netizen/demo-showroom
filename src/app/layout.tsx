import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sanjaya Motor Sport — Katalog Stok Motor Bekas Berkualitas",
  description:
    "Daftar stok unit motor bekas siap pakai di Sanjaya Motor Sport. Cek tipe, tahun, warna, nomor polisi, dan harga penawaran terbaru.",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Sanjaya Motor Sport — Katalog Stok Motor Bekas",
    description:
      "Cek daftar stok motor ready terbaru lengkap dengan tahun, warna, plat nomor, dan harga penawaran.",
    type: "website",
    locale: "id_ID",
    images: ["/image_6caf49b0.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="antialiased min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js');
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}
