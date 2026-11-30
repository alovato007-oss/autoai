import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function CapitalCityPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) redirect("/login?next=%2Fcapital-city");

  return (
    <main style={{ height: "100dvh", width: "100%", overflow: "hidden", background: "#071526" }}>
      <iframe
        title="AutoAI Capital Cloud City"
        src="/capital-city.html"
        style={{ display: "block", width: "100%", height: "100%", border: 0 }}
        allow="fullscreen"
      />
    </main>
  );
}
