import { useEffect } from "react";
import { AuthProvider, takeReturnPath, useAuth } from "./auth.tsx";
import { RouterProvider, useRouter, Link } from "./router.tsx";
import { isConfigured } from "./supabase.ts";
import { Header } from "./components/Header.tsx";
import { Card, Loading } from "./components/Ui.tsx";
import { LoginPage } from "./pages/LoginPage.tsx";
import { CampaignsPage } from "./pages/CampaignsPage.tsx";
import { CampaignPage } from "./pages/CampaignPage.tsx";
import { InvitePage } from "./pages/InvitePage.tsx";

export function App() {
  if (!isConfigured) {
    return (
      <main className="page page-narrow">
        <Card title="Configuração incompleta">
          <p>Defina VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY (veja .env.example).</p>
        </Card>
      </main>
    );
  }
  return (
    <AuthProvider>
      <RouterProvider>
        <Header />
        <Screens />
      </RouterProvider>
    </AuthProvider>
  );
}

function Screens() {
  const { session, loading } = useAuth();
  const { route, path, navigate } = useRouter();

  // After the Discord redirect, go back to where the user started (for example an invite).
  useEffect(() => {
    if (!session) return;
    const returnPath = takeReturnPath();
    if (returnPath && returnPath !== path) navigate(returnPath);
  }, [session, path, navigate]);

  if (loading) return <main className="page"><Loading /></main>;
  if (!session) return <LoginPage returnPath={path} />;

  switch (route.name) {
    case "campaigns":
      return <CampaignsPage />;
    case "campaign":
      return <CampaignPage key={route.campaignId} campaignId={route.campaignId} />;
    case "invite":
      return <InvitePage token={route.token} />;
    default:
      return (
        <main className="page">
          <Card title="Página não encontrada">
            <Link to="/" className="button">Ir para minhas campanhas</Link>
          </Card>
        </main>
      );
  }
}
