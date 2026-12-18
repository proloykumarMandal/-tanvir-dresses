import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tanvir Dresses",
  description: "Ethnic, Saree ও Festive কালেকশন",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="bn">
      <body className="bg-stone-50 text-stone-900">
        {children}
        <Script
                    src={"https://" + "checkout." + "razorpay.com" + "/v1/checkout.js"}

       strategy="lazyOnload"
        />
      </body>
    </html>
  );
}
