import type { Metadata, Viewport } from "next";
import { Caveat, Inter } from "next/font/google";
import { RegisterServiceWorker } from "@/components/pwa/register-sw";
import { AppToaster } from "@/components/toast";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"],
});

// Handwriting used for sample goals and the footer wordmark texture.
const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Waymark | Set your goals. We'll check on you.",
    template: "%s | Waymark",
  },
  description:
    "Pick your checkpoints, then talk through your progress with an AI that remembers what you said you'd do.",
  applicationName: "Waymark",
  appleWebApp: { capable: true, title: "Waymark", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#f3f1ea",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${caveat.variable} h-full antialiased`}
    >
      {/* Browser extensions such as Grammarly add attributes to <body> before React loads. */}
      <body className="flex min-h-full flex-col font-sans" suppressHydrationWarning>
        {children}
        <AppToaster />
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
