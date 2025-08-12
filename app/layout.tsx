import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "sonner";
import NavigationBar from "@/components/NavigationBar";

export const metadata: Metadata = {
  title: "Incident Management System",
  description: "Deloitte's IMS",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="pt-[9vh] bg-gray-100 min-h-screen">
          <NavigationBar />
          <Toaster richColors position="top-right" />
          {children}
        </div>
      </body>
    </html>
  );
}
