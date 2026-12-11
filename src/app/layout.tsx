import type { Metadata, Viewport } from "next";
// Fuentes Geist empaquetadas en npm (next/font/local): el build no necesita internet.
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import localFont from "next/font/local";
import "./globals.css";

// Serif de alto contraste parecida a la de los títulos del manual de marca (licencia OFL).
const gloock = localFont({
  src: "../fonts/Gloock-Regular.ttf",
  variable: "--font-gloock",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Rosinelda · Heladería, frutería y cafetería en Ibarra",
    template: "%s · Rosinelda",
  },
  description:
    "Helados artesanales, copas, frutas y cafetería desde 1988 en Ibarra, Imbabura. Gestión de ventas, facturación e inventario.",
  icons: { icon: "/logo-rosinelda.png" },
};

export const viewport: Viewport = {
  themeColor: "#e81f76",
};

// Aplica el tema guardado antes de pintar (evita el "parpadeo" claro → oscuro).
const themeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} ${gloock.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
