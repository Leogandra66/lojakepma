import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const target = location.pathname + location.search;
  const { isAdmin, isLoading: adminLoading } = useAdmin();

  if (authLoading || adminLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="space-y-4 w-64">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to={`/entrar?redirect=${encodeURIComponent(target)}`} replace />;
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <div className="w-full max-w-md space-y-4 rounded-lg border border-border bg-card p-8 text-center">
          <h1 className="font-heading text-xl font-bold">Acesso restrito</h1>
          <p className="text-sm text-muted-foreground">
            Você está conectado como <strong className="text-foreground">{user.email}</strong>, que não possui acesso ao painel administrativo.
          </p>
          <Button
            className="w-full"
            onClick={async () => {
              await signOut();
              navigate(`/entrar?redirect=${encodeURIComponent(target)}`, { replace: true });
            }}
          >
            Entrar com conta de administrador
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => navigate("/")}>Voltar para a loja</Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
