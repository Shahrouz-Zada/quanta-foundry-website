import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Source_Serif_4 } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import './globals.css';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ChatAssistant from '@/components/ui/ChatAssistant';
import RouteAwareShell from '@/components/layout/RouteAwareShell';
import { I18nProvider } from '@/lib/i18n';
import { getLang, hasLangCookie } from '@/lib/lang-server';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-serif',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-mono',
});

const SITE_COPY = {
  en: {
    title: 'Quanta Foundry | Applied Research & Project-Based Learning',
    description:
      'An independent applied research and project-based learning community bridging academia and industry through Applied AI, Quantitative Finance, and Quantum Software.',
    short:
      'An independent applied research and project-based learning community in Applied AI, Quantitative Finance, and Quantum Software.',
    alt: 'Quanta Foundry — Applied Research & Project-Based Learning',
    locale: 'en_US',
  },
  fr: {
    title: 'Quanta Foundry | Recherche appliquée et apprentissage par projets',
    description:
      'Une communauté indépendante de recherche appliquée et d’apprentissage par projets qui relie le monde académique et l’industrie : IA appliquée, finance quantitative et logiciel quantique.',
    short:
      'Une communauté indépendante de recherche appliquée et d’apprentissage par projets : IA appliquée, finance quantitative et logiciel quantique.',
    alt: 'Quanta Foundry — Recherche appliquée et apprentissage par projets',
    locale: 'fr_FR',
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const c = SITE_COPY[await getLang()];
  return {
    metadataBase: new URL('https://www.quantafoundry.com'),
    title: {
      default: c.title,
      template: '%s | Quanta Foundry',
    },
    description: c.description,
    keywords: [
      'applied research community',
      'project-based learning',
      'quantitative finance',
      'applied AI',
      'quantum software',
      'reading club',
      'deep tech',
      'Paris',
      'recherche appliquée',
      'apprentissage par projets',
      'finance quantitative',
      'intelligence artificielle',
    ],
    authors: [{ name: 'Quanta Foundry' }],
    openGraph: {
      type: 'website',
      locale: c.locale,
      alternateLocale: c.locale === 'fr_FR' ? 'en_US' : 'fr_FR',
      url: 'https://www.quantafoundry.com',
      siteName: 'Quanta Foundry',
      title: c.title,
      description: c.short,
      images: [{ url: '/og-image.png', width: 1200, height: 630, alt: c.alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: c.title,
      description: c.short,
      images: ['/og-image.png'],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [lang, chosen] = await Promise.all([getLang(), hasLangCookie()]);
  return (
    <html lang={lang} className={`${inter.variable} ${sourceSerif.variable} ${jetbrainsMono.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                '@context': 'https://schema.org',
                '@type': 'Organization',
                name: 'Quanta Foundry',
                url: 'https://www.quantafoundry.com',
                logo: 'https://www.quantafoundry.com/images/logo.jpg',
                description:
                  'An independent applied research and project-based learning community bridging academia and industry through Applied AI, Quantitative Finance, and Quantum Software.',
                address: {
                  '@type': 'PostalAddress',
                  addressLocality: 'Paris',
                  addressCountry: 'FR',
                },
                sameAs: [],
              },
              {
                '@context': 'https://schema.org',
                '@type': 'WebSite',
                name: 'Quanta Foundry',
                alternateName: ["QuantaFoundry", "quantafoundry.com"],
                url: 'https://www.quantafoundry.com',
              },
            ]),
          }}
        />
      </head>
      <body className={`${inter.className} antialiased bg-white text-[#0A1929]`}>
        {/*
          RouteAwareShell conditionally renders Navbar, Footer, and ChatAssistant.
          On /workspace-q/learning-sessions routes these are fully absent from
          the DOM — not just visually hidden — so they remain keyboard-inaccessible.
          The public pages continue to render the full site chrome as before.
        */}
        <I18nProvider initialLang={lang} fromCookie={chosen}>
          <RouteAwareShell
            navbar={<Navbar />}
            footer={<Footer />}
            chat={<ChatAssistant />}
          >
            {children}
          </RouteAwareShell>
        </I18nProvider>
        <Analytics />
      </body>
    </html>
  );
}
