import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { Navbar } from "./components/layout/Navbar";
import { Sidebar } from "./components/layout/Sidebar";
import { Login } from "./pages/Login";
import { useAuth } from "./auth/useAuth";
import { ColaProvider } from "./offline/ColaProvider";

// Cada pantalla se descarga solo cuando se visita por primera vez.
const Dashboard = lazy(() => import("./pages/Dashboard").then((m) => ({ default: m.Dashboard })));
const POS = lazy(() => import("./pages/POS").then((m) => ({ default: m.POS })));
const Inventario = lazy(() => import("./pages/Inventario").then((m) => ({ default: m.Inventario })));
const Clientes = lazy(() => import("./pages/Clientes").then((m) => ({ default: m.Clientes })));
const Ventas = lazy(() => import("./pages/Ventas").then((m) => ({ default: m.Ventas })));
const Reportes = lazy(() => import("./pages/Reportes").then((m) => ({ default: m.Reportes })));

function Cargando() {
  return (
    <div className="flex h-40 items-center justify-center text-sm text-slate-500">Cargando…</div>
  );
}

function App() {
  const { session, cargando } = useAuth();

  if (cargando) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-100 text-sm text-slate-500">
        Cargando…
      </div>
    );
  }

  if (!session) return <Login />;

  return (
    <ColaProvider>
      <BrowserRouter>
        <div className="flex h-screen min-h-0 flex-col bg-slate-100">
          <Navbar />
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
            <Sidebar />
            <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 md:p-6">
              <div className="mx-auto max-w-7xl">
                <Suspense fallback={<Cargando />}>
                  <Routes>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/pos" element={<POS />} />
                    <Route path="/inventario" element={<Inventario />} />
                    <Route path="/clientes" element={<Clientes />} />
                    <Route path="/ventas" element={<Ventas />} />
                    <Route path="/reportes" element={<Reportes />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </Suspense>
              </div>
            </main>
          </div>
        </div>
      </BrowserRouter>
    </ColaProvider>
  );
}

export default App;
