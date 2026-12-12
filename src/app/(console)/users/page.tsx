import { redirect } from "next/navigation";
import { getActor } from "@/lib/auth";
import { UsersClient } from "@/components/users-client";
export default async function UsersPage() { const actor = await getActor(); if (actor?.role !== "admin") redirect("/dashboard"); return <UsersClient />; }
