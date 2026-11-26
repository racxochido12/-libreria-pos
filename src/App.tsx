import { useState } from "react";
import { Navbar } from "./components/layout/Navbar";
import { Sidebar, type SidebarRoute } from "./components/layout/Sidebar";
import { Dashboard } from "./pages/Dashboard";
import { POS } from "./pages/POS";
import { Inventario } from "./pages/Inventario";
import { Clientes } from "./pages/Clientes";
import { Ventas } from "./pages/Ventas";
import { Reportes } from "./pages/Reportes";
import { Login } from "./pages/Login";
import { useAuth } from "./auth/useAuth";

function App() {
  const { session, cargando } = useAuth();
  const [route, setRoute] = useState<SidebarRoute>("dashboard");

  if (cargando) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-100 text-sm text-slate-500">
        Cargando…
      </div>
    );
  }

  if (!session) return <Login />;

  const renderPage = () => {
    switch (route) {
      case "dashboard":
        return <Dashboard />;
      case "pos":
        return <POS />;
      case "inventario":
        return <Inventario />;
      case "clientes":
        return <Clientes />;
      case "ventas":
        return <Ventas />;
      case "reportes":
        return <Reportes />;
      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen min-h-0 flex-col bg-slate-100">
      <Navbar />
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
        <Sidebar active={route} onChange={setRoute} />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4 md:p-6">
          <div className="mx-auto max-w-7xl">{renderPage()}</div>
        </main>
      </div>
    </div>
  );
}

export default App;