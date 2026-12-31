import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cemani Motor Sport (Demo) — Katalog & Pembukuan Showroom",
  description:
    "Demo interaktif aplikasi katalog stok dan pembukuan showroom kendaraan oleh Cemani Tech (contohshowroom.faridfauzi.my.id). Seluruh data bersifat fiktif dan tersimpan di browser Anda.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/image_6caf49b0.jpg",
    apple: "/image_6caf49b0.jpg",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" translate="no">
      <body className="antialiased min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {children}
        <script
          dangerouslySetInnerHTML={{
            __html: `if ('serviceWorker' in navigator) { window.addEventListener('load', function() { navigator.serviceWorker.register('/sw.js'); }); }`,
          }}
        />
      </body>
    </html>
  );
}
