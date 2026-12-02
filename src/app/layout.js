// src/app/layout.js

import { SITE } from "../utils/site.mjs";
import localFont from "next/font/local";
import "../../styles/globals.css";

const rubik = localFont({
  src: "../fonts/rubik.woff2",
  weight: "300 900",
  variable: "--font-rubik",
  display: "swap"
});

const sourceCodePro = localFont({
  src: "../fonts/source-code-pro.woff2",
  weight: "200 900",
  variable: "--font-source-code-pro",
  display: "swap"
});

const eduFont = localFont({
  src: "../fonts/edu-au-vic-wa-nt-guides.woff2",
  weight: "400 700",
  variable: "--font-edu-au",
  display: "swap",
  preload: false
});

const rockSalt = localFont({
  src: "../fonts/rock-salt.woff2",
  weight: "400",
  variable: "--font-rock-salt",
  display: "swap",
  preload: false
});

export const metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.name,
    template: `%s | ${SITE.name}`
  },
  description: SITE.description,
  openGraph: {
    siteName: SITE.name,
    type: "website",
    locale: "en_AU"
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={`${rubik.variable} ${sourceCodePro.variable} ${eduFont.variable} ${rockSalt.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}