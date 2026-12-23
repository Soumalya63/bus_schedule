import { useState } from "react";
import AuthModal from "./components/AuthModal";
import BookingPaymentModal from "./components/BookingPaymentModal";
import FleetSchedule from "./components/FleetSchedule";
import Footer from "./components/Footer";
import Hero from "./components/Hero";
import MyTicketsModal from "./components/MyTicketsModal";
import NavBar from "./components/NavBar";
import NetworkMap from "./components/NetworkMap";
import RouteFinder from "./components/RouteFinder";

const AUTH_STORAGE_KEY = "delhipulse_user_v1";

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY);
      return saved ? JSON.parse(saved).user : null;
    } catch {
      return null;
    }
  });
  const [showAuth, setShowAuth] = useState(false);
  const [showTickets, setShowTickets] = useState(false);
  const [activeJourney, setActiveJourney] = useState(null);
  const [bookingContext, setBookingContext] = useState(null);

  function handleAuthSuccess(payload) {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(payload));
    setUser(payload.user);
    setShowAuth(false);
  }

  function handleLogout() {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setUser(null);
    setShowTickets(false);
    setBookingContext(null);
  }

  return (
    <div className="min-h-screen bg-white font-body text-slate-900">
      <NavBar
        user={user}
        onOpenAuth={() => setShowAuth(true)}
        onOpenTickets={() => setShowTickets(true)}
        onLogout={handleLogout}
      />
      <Hero />
      <RouteFinder
        onSelectJourney={(journey) => setActiveJourney(journey)}
        onBookBus={(bus, source, destination) =>
          setBookingContext({ bus, source, destination })
        }
      />
      <NetworkMap
        activeJourney={activeJourney}
        onClearJourney={() => setActiveJourney(null)}
      />
      <FleetSchedule />
      <Footer />

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onSuccess={handleAuthSuccess}
        />
      )}

      {bookingContext && (
        <BookingPaymentModal
          bus={bookingContext.bus}
          source={bookingContext.source}
          destination={bookingContext.destination}
          user={user}
          onRequireAuth={() => setShowAuth(true)}
          onClose={() => setBookingContext(null)}
        />
      )}

      {showTickets && user && (
        <MyTicketsModal user={user} onClose={() => setShowTickets(false)} />
      )}
    </div>
  );
}
