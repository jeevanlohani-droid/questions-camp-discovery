import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Questionnaire owns its Back action; all other screens get a safe history fallback. */
export function PageBack() {
  const router = useRouter();
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (path.replace(/\/$/, "") === "/compass/take") return null;
  const compass = path.startsWith("/compass/");
  return <div className="mx-auto w-full max-w-6xl px-4 pt-4">
    {compass ? <Button asChild variant="ghost" size="sm"><Link to="/compass"><ArrowLeft className="size-4" />Back</Link></Button> :
      <Button variant="ghost" size="sm" onClick={() => { if (router.history.canGoBack()) router.history.back(); else router.navigate({ to: path === "/" ? "/listings" : "/" }); }}><ArrowLeft className="size-4" />Back</Button>}
  </div>;
}