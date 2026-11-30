import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { STUDIO } from "@/lib/format";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MotionProvider } from "@/components/MotionPrimitives";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  weight: ["500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  weight: ["400", "500"],
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = "https://beautystudionailart.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${STUDIO.name} — Nail Art Atelier & Booking Bandung`,
    template: `%s — ${STUDIO.name}`,
  },
  description:
    "Booking mandiri perawatan kuku di Bandung: pilih stilis, unggah referensi desain, atur slot tanpa antre. Katalog gel polish, french, 3D art, dan extension.",
  alternates: { canonical: "/" },
  openGraph: {
    title: `${STUDIO.name} — Nail Art Atelier & Booking Bandung`,
    description: STUDIO.tagline,
    url: siteUrl,
    siteName: STUDIO.name,
    locale: "id_ID",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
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
      className={`${bricolage.variable} ${jakarta.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col bg-porcelain text-navy selection:bg-cobalt/15 selection:text-cobalt">
        <MotionProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </MotionProvider>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
