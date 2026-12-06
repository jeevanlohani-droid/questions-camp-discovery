import { createFileRoute } from "@tanstack/react-router";
import { SupportConversations } from "@/components/support-conversations";
import { supportQuery } from "@/lib/support";
export const Route = createFileRoute("/_authenticated/help")({
  loader: ({ context }) => context.queryClient.ensureQueryData(supportQuery(context.user.id)),
  head: () => ({
    meta: [
      { title: "Help & contact — Questions Camp" },
      {
        name: "description",
        content: "Ask the Questions Camp team for help and follow your saved conversations.",
      },
      { property: "og:title", content: "Help & contact — Questions Camp" },
      { property: "og:description", content: "Your private Questions Camp Help conversations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => {
    const { user } = Route.useRouteContext();
    return (
      <div className="portal-page">
        <header className="portal-heading">
          <h1>Help & contact</h1>
          <p>Your conversations with the Questions Camp team.</p>
        </header>
        <SupportConversations userId={user.id} />
      </div>
    );
  },
});
