import React, { useState, useEffect } from "react";
import { Gavel, Mail, Lock, User, Phone, MapPin, Sparkles, UserPlus, LogIn, RefreshCcw } from "lucide-react";
import Navbar from "./components/Navbar.tsx";
import Toast, { ToastMessage } from "./components/Toast.tsx";
import BuyerDashboard from "./components/BuyerDashboard.tsx";
import AdminDashboard from "./components/AdminDashboard.tsx";
import AuctionDetailPage from "./components/AuctionDetailPage.tsx";
import ProfileView from "./components/ProfileView.tsx";
import MyBidsView from "./components/MyBidsView.tsx";
import WonAuctionsView from "./components/WonAuctionsView.tsx";
import { authApi, auctionApi, getCurrentUser, removeToken, setToken, setCurrentUser } from "./lib/api.ts";

export default function App() {
  const [user, setUser] = useState<any | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<string>("dashboard"); // dashboard, profile, my-bids, won-auctions, auction-:id
  const [selectedAuctionId, setSelectedAuctionId] = useState<string | null>(null);

  // Authentication Flow selection
  const [isRegistering, setIsRegistering] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = useState({
    full_name: "",
    email: "",
    mobile: "",
    address: "",
    password: ""
  });

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const addToast = (text: string, type: "success" | "error" | "info" = "info") => {
    setToasts((prev) => [
      ...prev,
      { id: `${Date.now()}-${Math.floor(Math.random() * 1000)}`, text, type }
    ]);
  };
  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Auctions ledger state
  const [auctions, setAuctions] = useState<any[]>([]);
  const [activeBidChangeTrigger, setActiveBidChangeTrigger] = useState<number>(0);

  // Load user from localStorage on mount
  useEffect(() => {
    const cachedUser = getCurrentUser();
    const token = localStorage.getItem("auction_token");
    if (cachedUser && token) {
      setUser(cachedUser);
      setTokenState(token);
    }
    loadAllAuctions();
  }, []);

  // Listen to Server-Sent Events (SSE) for real-time multiplayer updates
  useEffect(() => {
    console.log("Initializing Real-Time Live Feed Listener (SSE)...");
    const eventSource = new EventSource("/api/live-updates");

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        console.log("Real-time event received:", data.type, data);

        if (data.type === "CONNECTED") {
          console.log("Successfully connected to real-time feed server.");
        } else if (data.type === "NEW_BID") {
          addToast(
            `${data.buyerName} placed a new highest bid of ₹${data.bidAmount.toLocaleString()}!`,
            "info"
          );
          // Increment trigger to force detail page or dashboard to fetch newest numbers
          setActiveBidChangeTrigger((prev) => prev + 1);
          loadAllAuctions();
        } else if (data.type === "AUCTION_CLOSED_WINNER") {
          addToast(
            `Hammer dropped! ${data.winnerName} won "${data.productName}" for ₹${data.winningAmount.toLocaleString()}!`,
            "success"
          );
          setActiveBidChangeTrigger((prev) => prev + 1);
          loadAllAuctions();
        } else if (data.type === "AUCTION_CLOSED_NO_BIDS") {
          addToast(`An active auction closed without any registered bids.`, "info");
          setActiveBidChangeTrigger((prev) => prev + 1);
          loadAllAuctions();
        } else if (data.type === "AUCTION_STATUS_CHANGED") {
          loadAllAuctions();
        } else if (data.type === "AUCTION_CREATED") {
          addToast(`A new auction item was listed: "${data.auction.product.product_name}"!`, "success");
          loadAllAuctions();
        } else if (data.type === "AUCTION_MODIFIED") {
          loadAllAuctions();
        }
      } catch (e) {
        console.error("SSE parse error:", e);
      }
    };

    eventSource.onerror = (err) => {
      console.warn("SSE connection interrupted. Reconnecting automatically...");
    };

    return () => {
      eventSource.close();
    };
  }, []);

  const loadAllAuctions = async () => {
    try {
      const data = await auctionApi.getAll();
      setAuctions(data);
    } catch (err) {
      console.error("Failed to sync auctions feed:", err);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginForm.email || !loginForm.password) {
      addToast("Email and password fields cannot be empty.", "error");
      return;
    }

    try {
      const response = await authApi.login(loginForm.email, loginForm.password);
      setUser(response.user);
      setTokenState(response.token);
      setActiveView("dashboard");
      addToast(`Welcome back, ${response.user.full_name}!`, "success");
    } catch (err: any) {
      addToast(err.message || "Login failed. Check your coordinates.", "error");
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const { full_name, email, mobile, address, password } = registerForm;
    if (!full_name || !email || !mobile || !address || !password) {
      addToast("All registration parameters must be provided.", "error");
      return;
    }

    try {
      const response = await authApi.register(registerForm);
      setUser(response.user);
      setTokenState(response.token);
      setActiveView("dashboard");
      addToast(`Account created! Welcome to AURA, ${response.user.full_name}!`, "success");
    } catch (err: any) {
      addToast(err.message || "Registration failed. Try again.", "error");
    }
  };

  const handleLogout = () => {
    removeToken();
    setUser(null);
    setTokenState(null);
    setActiveView("dashboard");
    setSelectedAuctionId(null);
    addToast("Logged out successfully. See you at the next bidding camp!", "success");
  };

  // testing shortcuts helper
  const handlePreloadCredentials = (role: "buyer" | "admin") => {
    if (role === "buyer") {
      setLoginForm({ email: "buyer1@example.com", password: "password123" });
      addToast("Test Buyer credentials pre-filled.", "info");
    } else {
      setLoginForm({ email: "admin@example.com", password: "admin123" });
      addToast("Test Administrator credentials pre-filled.", "info");
    }
  };

  // Routing and view changes
  const handleViewChange = (view: string) => {
    setActiveView(view);
    if (view === "dashboard") {
      setSelectedAuctionId(null);
    }
  };

  const handleJoinAuction = (id: string) => {
    setSelectedAuctionId(id);
    setActiveView(`auction-${id}`);
  };

  // Render content according to active routing view
  const renderViewContent = () => {
    if (activeView.startsWith("auction-") && selectedAuctionId) {
      return (
        <AuctionDetailPage
          auctionId={selectedAuctionId}
          onBack={() => handleViewChange("dashboard")}
          onNotify={addToast}
          currentUser={user}
          activeBidChangeTrigger={activeBidChangeTrigger}
        />
      );
    }

    switch (activeView) {
      case "dashboard":
        if (user && user.role === "Admin") {
          return (
            <AdminDashboard
              onNotify={addToast}
              onRefreshAll={loadAllAuctions}
              auctions={auctions}
            />
          );
        }
        return (
          <BuyerDashboard
            auctions={auctions}
            onJoinAuction={handleJoinAuction}
            onRefresh={loadAllAuctions}
          />
        );
      case "profile":
        return (
          <ProfileView
            currentUser={user}
            onNotify={addToast}
            onUserUpdate={(updatedUser) => {
              setUser(updatedUser);
              setCurrentUser(updatedUser);
            }}
          />
        );
      case "my-bids":
        return <MyBidsView onJoinAuction={handleJoinAuction} onNotify={addToast} />;
      case "won-auctions":
        return <WonAuctionsView onNotify={addToast} />;
      default:
        return (
          <BuyerDashboard
            auctions={auctions}
            onJoinAuction={handleJoinAuction}
            onRefresh={loadAllAuctions}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      <Navbar
        currentUser={user}
        onLogout={handleLogout}
        activeView={activeView}
        onViewChange={handleViewChange}
      />

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {user ? (
          /* Logged In Workspace */
          renderViewContent()
        ) : (
          /* Authentication Screen (Unauthenticated visitors) */
          <div className="max-w-md mx-auto my-12" id="authentication-portal">
            <div className="bg-slate-950 border border-slate-850 p-8 rounded-3xl shadow-2xl relative space-y-6">
              
              {/* App Identity Banner */}
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-2xl flex items-center justify-center text-slate-950 mx-auto shadow-md">
                  <Gavel className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-100 tracking-tight font-sans">
                    AURA AUCTIONS
                  </h2>
                  <p className="text-xxs text-slate-500 font-mono uppercase tracking-widest">
                    Real-time High-Value Assets
                  </p>
                </div>
              </div>

              {/* Sub-Tabs switcher */}
              <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-850">
                <button
                  type="button"
                  onClick={() => setIsRegistering(false)}
                  className={`flex-grow py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    !isRegistering ? "bg-slate-800 text-amber-400 font-bold" : "text-slate-400"
                  }`}
                  id="switch-to-login"
                >
                  <LogIn className="w-3.5 h-3.5" /> Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setIsRegistering(true)}
                  className={`flex-grow py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isRegistering ? "bg-slate-800 text-amber-400 font-bold" : "text-slate-400"
                  }`}
                  id="switch-to-register"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Create Account
                </button>
              </div>

              {/* Form rendering */}
              {!isRegistering ? (
                /* Login form */
                <form onSubmit={handleLogin} className="space-y-4" id="login-form">
                  <div className="space-y-1">
                    <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type="email"
                        required
                        value={loginForm.email}
                        onChange={(e) => setLoginForm((prev) => ({ ...prev, email: e.target.value }))}
                        placeholder="buyer1@example.com"
                        className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-100 rounded-xl pl-10 pr-4 py-2.5 text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block">Security Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type="password"
                        required
                        value={loginForm.password}
                        onChange={(e) => setLoginForm((prev) => ({ ...prev, password: e.target.value }))}
                        placeholder="••••••••"
                        className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-100 rounded-xl pl-10 pr-4 py-2.5 text-xs outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer hover:shadow-lg hover:shadow-amber-500/10 transition-all"
                    id="btn-login"
                  >
                    Authenticate Credentials
                  </button>
                </form>
              ) : (
                /* Register form */
                <form onSubmit={handleRegister} className="space-y-4" id="register-form">
                  <div className="space-y-1">
                    <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        required
                        value={registerForm.full_name}
                        onChange={(e) => setRegisterForm((prev) => ({ ...prev, full_name: e.target.value }))}
                        placeholder="Rahul Sharma"
                        className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-100 rounded-xl pl-10 pr-4 py-2.5 text-xs outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-500" />
                        <input
                          type="email"
                          required
                          value={registerForm.email}
                          onChange={(e) => setRegisterForm((prev) => ({ ...prev, email: e.target.value }))}
                          placeholder="rahul@example.com"
                          className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-100 rounded-xl pl-9 pr-3 py-2 text-xs outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block">Mobile Number</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-3 w-3.5 h-3.5 text-slate-500" />
                        <input
                          type="tel"
                          required
                          value={registerForm.mobile}
                          onChange={(e) => setRegisterForm((prev) => ({ ...prev, mobile: e.target.value }))}
                          placeholder="9876543210"
                          className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-100 rounded-xl pl-9 pr-3 py-2 text-xs outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block">Physical Shipping Address</label>
                    <div className="relative">
                      <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                      <textarea
                        required
                        rows={2}
                        value={registerForm.address}
                        onChange={(e) => setRegisterForm((prev) => ({ ...prev, address: e.target.value }))}
                        placeholder="Street, City, State, ZIP..."
                        className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-100 rounded-xl pl-10 pr-4 py-2 text-xs outline-none leading-relaxed"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block">Security Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                      <input
                        type="password"
                        required
                        value={registerForm.password}
                        onChange={(e) => setRegisterForm((prev) => ({ ...prev, password: e.target.value }))}
                        placeholder="Min 6 characters"
                        className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 text-slate-100 rounded-xl pl-10 pr-4 py-2.5 text-xs outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer hover:shadow-lg hover:shadow-amber-500/10 transition-all"
                    id="btn-register"
                  >
                    Register New Account
                  </button>
                </form>
              )}

              {/* Developer testing shortcuts (extremely convenient) */}
              <div className="pt-4 border-t border-slate-900 space-y-3">
                <span className="text-4xs uppercase tracking-widest font-mono text-slate-500 block text-center">
                  Reviewer Testing Shortcuts
                </span>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handlePreloadCredentials("buyer")}
                    className="py-2 px-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500 hover:text-amber-400 text-xxs font-mono text-slate-300 font-semibold cursor-pointer transition-all"
                    id="btn-shortcut-buyer"
                  >
                    👤 Prefill Buyer
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePreloadCredentials("admin")}
                    className="py-2 px-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500 hover:text-amber-400 text-xxs font-mono text-slate-300 font-semibold cursor-pointer transition-all"
                    id="btn-shortcut-admin"
                  >
                    🔑 Prefill Admin
                  </button>
                </div>
              </div>

            </div>
          </div>
        )}
      </main>

      <footer className="bg-slate-950 border-t border-slate-850/60 py-6 mt-12 text-center text-slate-500 text-xxs font-mono" id="main-footer">
        <p>© 2026 AURA Online Auction Platform • Developed with React & Custom Server Timer Engine</p>
      </footer>

      {/* Slide-in notifications */}
      <Toast toasts={toasts} removeToast={removeToast} />
    </div>
  );
}
