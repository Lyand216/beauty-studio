import type { Metadata } from "next";
import { Italiana, Figtree, IBM_Plex_Mono } from "next/font/google";
import { STUDIO } from "@/lib/format";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import "./globals.css";

const italiana = Italiana({
  variable: "--font-italiana",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
});

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
  display: "swap",
});

const plex = IBM_Plex_Mono({
  variable: "--font-plex",
  weight: ["400", "500"],
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = "https://beauty-studio.demo";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${STUDIO.name} — Booking & Katalog Nail Art`,
    template: `%s — ${STUDIO.name}`,
  },
  description:
    "Booking mandiri perawatan kuku di Bandung: pilih stilis, unggah referensi desain, atur slot tanpa antre. Katalog gel polish, french, 3D art, dan extension.",
  alternates: { canonical: "/" },
  openGraph: {
    title: `${STUDIO.name} — Booking & Katalog Nail Art`,
    description: STUDIO.tagline,
    url: siteUrl,
    siteName: STUDIO.name,
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: STUDIO.name,
    description: STUDIO.tagline,
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "NailSalon",
  name: STUDIO.name,
  telephone: STUDIO.phone,
  address: STUDIO.address,
  openingHours: "Tu-Su 10:00-20:00",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${italiana.variable} ${figtree.variable} ${plex.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
