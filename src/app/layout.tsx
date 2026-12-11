import type { Metadata, Viewport } from "next";
// Fuentes empaquetadas localmente (next/font/local): el build no necesita internet.
import { GeistMono } from "geist/font/mono";
import localFont from "next/font/local";
import "./globals.css";

// Guía visual: Myriad Pro es comercial, así que la web usa su respaldo oficial, Open Sans (OFL).
const openSans = localFont({
  src: "../fonts/OpenSans-Variable.ttf",
  variable: "--font-open-sans",
  weight: "300 800",
  display: "swap",
});

const siteTitle = "Rosinelda · Heladería, frutería y cafetería en Ibarra";
const siteDescription = "Helados artesanales, copas, frutas y cafetería desde 1988 en Ibarra, Imbabura. Gestión de ventas, facturación e inventario.";

export const metadata: Metadata = {
  metadataBase: new URL("https://vibethon-2026.vercel.app"),
  title: {
    default: siteTitle,
    template: "%s · Rosinelda",
  },
  description: siteDescription,
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    locale: "es_EC",
    type: "website",
  },
  icons: { icon: "/logo-rosinelda.svg", apple: "/logo-rosinelda.png" },
};

export const viewport: Viewport = {
  themeColor: "#61340e",
};

// Aplica el tema guardado antes de pintar (evita el "parpadeo" claro → oscuro).
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${openSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
