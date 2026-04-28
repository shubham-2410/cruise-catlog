import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Navbar } from "@/components/layout/Navbar";
import NotFound from "@/pages/not-found";
import { CartProvider } from "@/context/CartContext";

import HomePage from "@/pages/HomePage";
import ListingDetail from "@/pages/ListingDetail";
import AdminPage from "@/pages/AdminPage";
import CartPage from "@/pages/CartPage";
import BookingPage from "@/pages/BookingPage";
import MyBookingsPage from "@/pages/MyBookingsPage";
import AdminUnlockPage from "@/pages/AdminUnlockPage";
import { ChatbotWidget } from "@/components/ChatbotWidget";

const queryClient = new QueryClient();

function Router() {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-grow pt-16">
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/listing/:id" component={ListingDetail} />
          <Route path="/cart" component={CartPage} />
          <Route path="/booking" component={BookingPage} />
          <Route path="/my-bookings" component={MyBookingsPage} />
          <Route path="/admin" component={AdminPage} />
          <Route path="/admin/unlock" component={AdminUnlockPage} />
          <Route component={NotFound} />
        </Switch>
      </main>
      
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <CartProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <ChatbotWidget />
          <Toaster />
          <SonnerToaster position="top-center" richColors />
        </CartProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
