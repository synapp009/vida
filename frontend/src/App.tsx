import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Landing from "./pages/Landing";
import Planner from "./pages/Planner";
import Itinerary from "./pages/Itinerary";
import Expert from "./pages/Expert";
import Dashboard from "./pages/Dashboard";
import AuthPage from "./pages/AuthPage";
import InfoPage from "./pages/InfoPage";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/plan" element={<Planner />} />
          <Route path="/trip/:id" element={<Itinerary />} />
          <Route path="/expert" element={<Expert />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/about" element={<InfoPage page="about" />} />
          <Route path="/blog" element={<InfoPage page="blog" />} />
          <Route path="/contact" element={<InfoPage page="contact" />} />
          <Route path="/privacy" element={<InfoPage page="privacy" />} />
          <Route path="/terms" element={<InfoPage page="terms" />} />
          <Route path="*" element={<InfoPage page="missing" />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Layout />
    </>
  );
}
