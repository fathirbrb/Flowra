import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Flowra | Smart Traffic Monitoring", description: "Academic Smart Mobility prototype for the MBK flyover area, Bandar Lampung." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="id"><body>{children}</body></html>; }
