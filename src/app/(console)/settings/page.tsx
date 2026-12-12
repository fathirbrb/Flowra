import { redirect } from "next/navigation";
import { getActor } from "@/lib/auth";
import { SettingsClient } from "@/components/settings-client";
export default async function SettingsPage() { const actor = await getActor(); if (actor?.role !== "admin") redirect("/dashboard"); return <SettingsClient />; }
