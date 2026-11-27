import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { PredictionsClient } from "@/components/predictions-client";

export const dynamic = "force-dynamic";

export default async function PredictionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <PredictionsClient />;
}
