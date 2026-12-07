import "@fontsource-variable/inter";
import "./globals.css";

export const metadata = {
  title: (process.env.NEXT_PUBLIC_APP_NAME || "Elimu AI") + " — CBE Assessment Generator",
  description: "Generate curriculum-aligned CBE assessments with marking schemes for Kenyan schools. Download as PDF or Word, share on WhatsApp, or give the test online.",
};
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  );
}
