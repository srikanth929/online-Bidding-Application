import React, { useState, useEffect } from "react";
import {
  Users,
  Compass,
  CheckCircle,
  TrendingUp,
  Package,
  Plus,
  Trash2,
  Edit2,
  Play,
  Pause,
  RotateCcw,
  UserX,
  UserCheck,
  FileSpreadsheet,
  Cpu,
  Sparkles,
  RefreshCw,
  Image as ImageIcon
} from "lucide-react";
import { adminApi, aiApi } from "../lib/api.ts";
import { DashboardStats, Product, Auction } from "../types.ts";

interface AdminDashboardProps {
  onNotify: (text: string, type: "success" | "error" | "info") => void;
  onRefreshAll: () => void;
  auctions: any[];
}

export default function AdminDashboard({ onNotify, onRefreshAll, auctions }: AdminDashboardProps) {
  const [activeSubTab, setActiveSubTab] = useState<"overview" | "products" | "auctions" | "buyers" | "results">("overview");
  const [stats, setStats] = useState<DashboardStats>({
    totalBuyers: 0,
    activeAuctions: 0,
    completedAuctions: 0,
    totalRevenue: 0,
    totalProducts: 0
  });

  // Products CRUD State
  const [products, setProducts] = useState<Product[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState({
    product_name: "",
    description: "",
    category: "",
    base_price: 10000,
    image: ""
  });
  const [isGeneratingAiDesc, setIsGeneratingAiDesc] = useState(false);

  // Auction Scheduling State
  const [isAuctionModalOpen, setIsAuctionModalOpen] = useState(false);
  const [auctionForm, setAuctionForm] = useState({
    product_id: "",
    start_time: "",
    end_time: "",
    minimum_increment: 500
  });

  // Buyers State
  const [buyers, setBuyers] = useState<any[]>([]);

  // Results State
  const [results, setResults] = useState<any[]>([]);

  // Loading States
  const [isLoading, setIsLoading] = useState(false);

  // Load everything on mount & when requested
  useEffect(() => {
    loadStats();
    loadProducts();
    loadBuyers();
    loadResults();
  }, [auctions]);

  const loadStats = async () => {
    try {
      const s = await adminApi.getDashboardStats();
      setStats(s);
    } catch (e: any) {
      console.error(e);
    }
  };

  const loadProducts = async () => {
    try {
      const p = await adminApi.getProducts();
      setProducts(p);
    } catch (e: any) {
      console.error(e);
    }
  };

  const loadBuyers = async () => {
    try {
      const b = await adminApi.getBuyers();
      setBuyers(b);
    } catch (e: any) {
      console.error(e);
    }
  };

  const loadResults = async () => {
    try {
      const r = await adminApi.getResults();
      setResults(r);
    } catch (e: any) {
      console.error(e);
    }
  };

  const refreshAllAdminData = () => {
    setIsLoading(true);
    Promise.all([loadStats(), loadProducts(), loadBuyers(), loadResults()]).finally(() => {
      setIsLoading(false);
      onRefreshAll();
      onNotify("Admin records successfully synchronized with live database.", "success");
    });
  };

  // --- PRODUCTS OPERATIONS ---
  const handleOpenProductCreate = () => {
    setEditingProduct(null);
    setProductForm({
      product_name: "",
      description: "",
      category: "Luxury Watches",
      base_price: 50000,
      image: ""
    });
    setIsProductModalOpen(true);
  };

  const handleOpenProductEdit = (prod: Product) => {
    setEditingProduct(prod);
    setProductForm({
      product_name: prod.product_name,
      description: prod.description,
      category: prod.category,
      base_price: prod.base_price,
      image: prod.image
    });
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.product_name || !productForm.description) {
      onNotify("Product Name and Description are required.", "error");
      return;
    }

    try {
      if (editingProduct) {
        await adminApi.updateProduct(editingProduct.id, productForm);
        onNotify("Product catalog updated successfully.", "success");
      } else {
        await adminApi.createProduct(productForm);
        onNotify("New product added to catalog database.", "success");
      }
      setIsProductModalOpen(false);
      loadProducts();
      loadStats();
    } catch (err: any) {
      onNotify(err.message || "Failed to save product.", "error");
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Are you sure you want to delete this product? This will purge all associated history.")) return;
    try {
      await adminApi.deleteProduct(id);
      onNotify("Product removed from catalog.", "success");
      loadProducts();
      loadStats();
    } catch (err: any) {
      onNotify(err.message || "Could not delete product.", "error");
    }
  };

  // Gemini AI Suggestion Feature
  const handleSuggestDescription = async () => {
    if (!productForm.product_name) {
      onNotify("Please provide a Product Name first to help Gemini understand the product.", "info");
      return;
    }
    setIsGeneratingAiDesc(true);
    try {
      const data = await aiApi.suggestDescription(productForm.product_name, productForm.category);
      setProductForm((prev) => ({ ...prev, description: data.description }));
      onNotify("Description generated by Gemini AI with high-end copywriting standards.", "success");
    } catch (err: any) {
      onNotify(err.message || "Gemini description helper failed.", "error");
    } finally {
      setIsGeneratingAiDesc(false);
    }
  };

  // --- AUCTION OPERATIONS ---
  const handleOpenScheduleAuction = () => {
    if (products.length === 0) {
      onNotify("Please add products first before scheduling an auction.", "info");
      return;
    }
    setAuctionForm({
      product_id: products[0].id,
      start_time: new Date().toISOString().slice(0, 16), // current local time
      end_time: new Date(Date.now() + 10 * 60 * 1000).toISOString().slice(0, 16), // end in 10 mins
      minimum_increment: 1000
    });
    setIsAuctionModalOpen(true);
  };

  const handleSaveAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auctionForm.product_id || !auctionForm.start_time || !auctionForm.end_time) {
      onNotify("All auction scheduler parameters are required.", "error");
      return;
    }

    try {
      await adminApi.createAuction({
        product_id: auctionForm.product_id,
        start_time: new Date(auctionForm.start_time).toISOString(),
        end_time: new Date(auctionForm.end_time).toISOString(),
        minimum_increment: Number(auctionForm.minimum_increment)
      });
      onNotify("Auction scheduled and broadcasted to buyer lobbies successfully.", "success");
      setIsAuctionModalOpen(false);
      onRefreshAll();
      loadStats();
    } catch (err: any) {
      onNotify(err.message || "Failed to schedule auction.", "error");
    }
  };

  const handleControlAuctionStatus = async (id: string, newStatus: string) => {
    try {
      await adminApi.updateAuction(id, { status: newStatus });
      onNotify(`Auction state updated to '${newStatus}' successfully.`, "success");
      onRefreshAll();
      loadStats();
    } catch (err: any) {
      onNotify(err.message || "Failed to modify auction state.", "error");
    }
  };

  const handleDeleteAuction = async (id: string) => {
    if (!confirm("Delete this auction schedule? This will discard active bids and clear the ledger.")) return;
    try {
      await adminApi.deleteAuction(id);
      onNotify("Auction schedule deleted.", "success");
      onRefreshAll();
      loadStats();
    } catch (err: any) {
      onNotify(err.message || "Failed to delete auction.", "error");
    }
  };

  // --- BUYER CONTROLS ---
  const handleToggleBuyerStatus = async (buyer: any) => {
    const nextStatus = buyer.status === "Active" ? "Suspended" : "Active";
    const msg = `Are you sure you want to change status of ${buyer.full_name} to ${nextStatus}?`;
    if (!confirm(msg)) return;

    try {
      await adminApi.updateBuyerStatus(buyer.id, nextStatus);
      onNotify(`Account status for ${buyer.full_name} changed to ${nextStatus}.`, "success");
      loadBuyers();
      loadStats();
    } catch (err: any) {
      onNotify(err.message || "Failed to change buyer status.", "error");
    }
  };

  const handleDeleteBuyer = async (id: string) => {
    if (!confirm("Are you sure you want to delete this buyer? This will permanently clean their session data.")) return;
    try {
      await adminApi.deleteBuyer(id);
      onNotify("Buyer account permanently purged.", "success");
      loadBuyers();
      loadStats();
    } catch (err: any) {
      onNotify(err.message || "Failed to delete buyer.", "error");
    }
  };

  // CSV/Text report download helper
  const handleDownloadCSV = () => {
    if (results.length === 0) {
      onNotify("No results compiled yet to download.", "info");
      return;
    }
    
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "ID,Product Name,Winner,Email,Winning Bid (INR),Total Bids,Won Date\n";
    
    results.forEach((row) => {
      csvContent += `"${row.id}","${row.productName}","${row.winnerName}","${row.winnerEmail}",${row.winningBid},${row.totalBids},"${new Date(row.wonAt).toLocaleDateString()}"\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Auction_Results_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify("Auction ledger sheet CSV download started.", "success");
  };

  return (
    <div className="space-y-6" id="admin-panel">
      {/* Admin Panel Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5" id="admin-header">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
            AURA Auction Control Center
          </h1>
          <p className="text-sm text-slate-400">
            System administration panel to schedule auctions, curate assets, moderate buyers, and inspect transaction ledgers.
          </p>
        </div>
        <button
          onClick={refreshAllAdminData}
          disabled={isLoading}
          className="flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
          id="btn-admin-sync"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          Synchronize Ledger
        </button>
      </div>

      {/* Primary Sub-Tabs Navigation */}
      <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-900 w-fit self-start" id="admin-subtabs">
        <button
          onClick={() => setActiveSubTab("overview")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
            activeSubTab === "overview" ? "bg-slate-800 text-amber-400 border border-slate-700" : "text-slate-400 hover:text-slate-200"
          }`}
          id="subtab-overview"
        >
          <TrendingUp className="w-3.5 h-3.5" />
          Overview Stats
        </button>
        <button
          onClick={() => setActiveSubTab("products")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
            activeSubTab === "products" ? "bg-slate-800 text-amber-400 border border-slate-700" : "text-slate-400 hover:text-slate-200"
          }`}
          id="subtab-products"
        >
          <Package className="w-3.5 h-3.5" />
          Assets Catalog ({products.length})
        </button>
        <button
          onClick={() => setActiveSubTab("auctions")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
            activeSubTab === "auctions" ? "bg-slate-800 text-amber-400 border border-slate-700" : "text-slate-400 hover:text-slate-200"
          }`}
          id="subtab-auctions"
        >
          <Compass className="w-3.5 h-3.5" />
          Auction Schedule ({auctions.length})
        </button>
        <button
          onClick={() => setActiveSubTab("buyers")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
            activeSubTab === "buyers" ? "bg-slate-800 text-amber-400 border border-slate-700" : "text-slate-400 hover:text-slate-200"
          }`}
          id="subtab-buyers"
        >
          <Users className="w-3.5 h-3.5" />
          Moderate Buyers ({buyers.length})
        </button>
        <button
          onClick={() => setActiveSubTab("results")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
            activeSubTab === "results" ? "bg-slate-800 text-amber-400 border border-slate-700" : "text-slate-400 hover:text-slate-200"
          }`}
          id="subtab-results"
        >
          <CheckCircle className="w-3.5 h-3.5" />
          Settled Results ({results.length})
        </button>
      </div>

      {/* 1. OVERVIEW VIEW */}
      {activeSubTab === "overview" && (
        <div className="space-y-6" id="overview-content">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-900 shadow-sm">
              <Users className="w-5 h-5 text-blue-400 mb-3" />
              <div className="text-2xl font-mono font-bold text-slate-100">{stats.totalBuyers}</div>
              <div className="text-xxs uppercase tracking-wider text-slate-500 font-mono font-semibold">Total Buyers</div>
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-900 shadow-sm">
              <Compass className="w-5 h-5 text-amber-400 mb-3 animate-pulse" />
              <div className="text-2xl font-mono font-bold text-slate-100">{stats.activeAuctions}</div>
              <div className="text-xxs uppercase tracking-wider text-slate-500 font-mono font-semibold">Active Auctions</div>
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-900 shadow-sm">
              <CheckCircle className="w-5 h-5 text-emerald-400 mb-3" />
              <div className="text-2xl font-mono font-bold text-slate-100">{stats.completedAuctions}</div>
              <div className="text-xxs uppercase tracking-wider text-slate-500 font-mono font-semibold">Closed Auctions</div>
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-900 shadow-sm">
              <TrendingUp className="w-5 h-5 text-yellow-400 mb-3" />
              <div className="text-2xl font-mono font-bold text-slate-100">₹{stats.totalRevenue.toLocaleString()}</div>
              <div className="text-xxs uppercase tracking-wider text-slate-500 font-mono font-semibold">Total Revenue</div>
            </div>

            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-900 col-span-2 md:col-span-4 lg:col-span-1">
              <Package className="w-5 h-5 text-purple-400 mb-3" />
              <div className="text-2xl font-mono font-bold text-slate-100">{stats.totalProducts}</div>
              <div className="text-xxs uppercase tracking-wider text-slate-500 font-mono font-semibold">Total Products</div>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-900 rounded-2xl p-6" id="welcome-memo">
            <h3 className="text-sm font-semibold text-slate-200 mb-2">Operational Insights Summary</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              AURA system is operating normally. Automatic countdown task sweeps the database once every second to gracefully settle bids. No critical thread blocks detected. You can safely scheduling new auctions on pre-existing catalog assets.
            </p>
          </div>
        </div>
      )}

      {/* 2. PRODUCT CATALOG VIEW */}
      {activeSubTab === "products" && (
        <div className="space-y-4" id="products-content">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-semibold text-slate-200 font-mono uppercase tracking-wider">Catalog Asset Records</h2>
            <button
              onClick={handleOpenProductCreate}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              id="btn-add-product"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              New Asset
            </button>
          </div>

          <div className="bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden shadow-sm overflow-x-auto">
            <table className="min-w-full text-slate-300 text-left text-xs" id="products-table">
              <thead className="bg-slate-900 text-slate-400 uppercase font-mono tracking-wider font-semibold border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3">Thumbnail</th>
                  <th className="px-5 py-3">Product Name</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Starting Price</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-900/45">
                    <td className="px-5 py-3">
                      <img
                        src={p.image}
                        alt={p.product_name}
                        className="w-10 h-10 object-cover rounded-lg border border-slate-800"
                        referrerPolicy="no-referrer"
                      />
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-100 max-w-xs truncate">
                      {p.product_name}
                      <span className="block text-xxs text-slate-500 font-normal line-clamp-1 mt-0.5">{p.description}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="bg-slate-900 text-slate-300 px-2.5 py-0.5 rounded-full text-xxs border border-slate-800">
                        {p.category}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono font-medium">₹{p.base_price.toLocaleString()}</td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenProductEdit(p)}
                          className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-amber-950/25 rounded-md transition-colors"
                          title="Edit Asset"
                          id={`btn-edit-prod-${p.id}`}
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(p.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/25 rounded-md transition-colors"
                          title="Delete Asset"
                          id={`btn-delete-prod-${p.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. AUCTION SCHEDULER VIEW */}
      {activeSubTab === "auctions" && (
        <div className="space-y-4" id="auctions-content">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-semibold text-slate-200 font-mono uppercase tracking-wider">Scheduled Auctions</h2>
            <button
              onClick={handleOpenScheduleAuction}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
              id="btn-schedule-auction"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              Schedule Auction
            </button>
          </div>

          <div className="bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden shadow-sm overflow-x-auto">
            <table className="min-w-full text-slate-300 text-left text-xs" id="auctions-table">
              <thead className="bg-slate-900 text-slate-400 uppercase font-mono tracking-wider font-semibold border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3">Product Asset</th>
                  <th className="px-5 py-3">Start Time</th>
                  <th className="px-5 py-3">End Time</th>
                  <th className="px-5 py-3">Increment</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {auctions.map((auc) => (
                  <tr key={auc.id} className="hover:bg-slate-900/45">
                    <td className="px-5 py-3 font-semibold text-slate-100 max-w-xs truncate">
                      {auc.product?.product_name || "Unknown Product"}
                    </td>
                    <td className="px-5 py-3 text-slate-400 font-mono">{new Date(auc.start_time).toLocaleString()}</td>
                    <td className="px-5 py-3 text-slate-400 font-mono">{new Date(auc.end_time).toLocaleString()}</td>
                    <td className="px-5 py-3 font-mono">₹{auc.minimum_increment.toLocaleString()}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`text-xxs font-bold px-2 py-0.5 rounded-full border ${
                          auc.status === "ACTIVE"
                            ? "bg-emerald-950/40 text-emerald-400 border-emerald-800"
                            : auc.status === "UPCOMING"
                            ? "bg-blue-950/40 text-blue-400 border-blue-800"
                            : auc.status === "PAUSED"
                            ? "bg-amber-950/40 text-amber-400 border-amber-800"
                            : "bg-slate-900 text-slate-500 border-slate-800"
                        }`}
                      >
                        {auc.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Control actions for start/pause/resume/close */}
                        {auc.status === "UPCOMING" && (
                          <button
                            onClick={() => handleControlAuctionStatus(auc.id, "ACTIVE")}
                            className="p-1 px-2 text-xxs font-bold bg-emerald-950 text-emerald-400 border border-emerald-850 hover:bg-emerald-900 rounded-md transition-colors cursor-pointer"
                            title="Force Start"
                            id={`btn-start-auc-${auc.id}`}
                          >
                            <Play className="w-2.5 h-2.5 inline mr-1" /> Start
                          </button>
                        )}
                        {auc.status === "ACTIVE" && (
                          <button
                            onClick={() => handleControlAuctionStatus(auc.id, "PAUSED")}
                            className="p-1 px-2 text-xxs font-bold bg-amber-950 text-amber-400 border border-amber-850 hover:bg-amber-900 rounded-md transition-colors cursor-pointer"
                            title="Pause Auction"
                            id={`btn-pause-auc-${auc.id}`}
                          >
                            <Pause className="w-2.5 h-2.5 inline mr-1" /> Pause
                          </button>
                        )}
                        {auc.status === "PAUSED" && (
                          <button
                            onClick={() => handleControlAuctionStatus(auc.id, "ACTIVE")}
                            className="p-1 px-2 text-xxs font-bold bg-emerald-950 text-emerald-400 border border-emerald-850 hover:bg-emerald-900 rounded-md transition-colors cursor-pointer"
                            title="Resume Auction"
                            id={`btn-resume-auc-${auc.id}`}
                          >
                            <Play className="w-2.5 h-2.5 inline mr-1" /> Resume
                          </button>
                        )}
                        {auc.status !== "CLOSED" && (
                          <button
                            onClick={() => handleControlAuctionStatus(auc.id, "CLOSED")}
                            className="p-1 px-2 text-xxs font-bold bg-rose-950 text-rose-400 border border-rose-850 hover:bg-rose-900 rounded-md transition-colors cursor-pointer"
                            title="Force Close & Declare Winner"
                            id={`btn-close-auc-${auc.id}`}
                          >
                            Close Auction
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteAuction(auc.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 rounded-md transition-colors"
                          title="Purge Auction"
                          id={`btn-delete-auc-${auc.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. BUYERS DIRECTORY MODERATION VIEW */}
      {activeSubTab === "buyers" && (
        <div className="space-y-4" id="buyers-content">
          <h2 className="text-sm font-semibold text-slate-200 font-mono uppercase tracking-wider">Registered Buyers</h2>

          <div className="bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden shadow-sm overflow-x-auto">
            <table className="min-w-full text-slate-300 text-left text-xs" id="buyers-table">
              <thead className="bg-slate-900 text-slate-400 uppercase font-mono tracking-wider font-semibold border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3">Full Name</th>
                  <th className="px-5 py-3">Email Address</th>
                  <th className="px-5 py-3">Mobile Number</th>
                  <th className="px-5 py-3">Physical Address</th>
                  <th className="px-5 py-3">Account Status</th>
                  <th className="px-5 py-3 text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {buyers.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-900/45">
                    <td className="px-5 py-3 font-semibold text-slate-100">{b.full_name}</td>
                    <td className="px-5 py-3 text-slate-400 font-mono">{b.email}</td>
                    <td className="px-5 py-3 text-slate-400 font-mono">{b.mobile}</td>
                    <td className="px-5 py-3 max-w-xs truncate text-slate-400">{b.address}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`text-xxs font-bold px-2 py-0.5 rounded-full border ${
                          b.status === "Active"
                            ? "bg-emerald-950/40 text-emerald-400 border-emerald-800"
                            : "bg-rose-950/40 text-rose-400 border-rose-800"
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleToggleBuyerStatus(b)}
                          className={`p-1 px-2 text-xxs font-bold border rounded-md transition-colors cursor-pointer flex items-center gap-1 ${
                            b.status === "Active"
                              ? "bg-rose-950/30 text-rose-400 border-rose-900 hover:bg-rose-900/30"
                              : "bg-emerald-950/30 text-emerald-400 border-emerald-900 hover:bg-emerald-900/30"
                          }`}
                          id={`btn-suspend-buyer-${b.id}`}
                        >
                          {b.status === "Active" ? (
                            <>
                              <UserX className="w-2.5 h-2.5" /> Suspend
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-2.5 h-2.5" /> Activate
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleDeleteBuyer(b.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/20 rounded-md transition-colors"
                          title="Purge Account"
                          id={`btn-delete-buyer-${b.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. SETTLED RESULTS VIEW */}
      {activeSubTab === "results" && (
        <div className="space-y-4" id="results-content">
          <div className="flex justify-between items-center">
            <h2 className="text-sm font-semibold text-slate-200 font-mono uppercase tracking-wider">Settled Ledger Results</h2>
            <button
              onClick={handleDownloadCSV}
              className="bg-slate-900 hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              id="btn-download-ledger"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
              Download Spreadsheet (.csv)
            </button>
          </div>

          <div className="bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden shadow-sm overflow-x-auto">
            <table className="min-w-full text-slate-300 text-left text-xs" id="results-table">
              <thead className="bg-slate-900 text-slate-400 uppercase font-mono tracking-wider font-semibold border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3">Winner Buyer</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Product Title</th>
                  <th className="px-5 py-3">Winning Amount</th>
                  <th className="px-5 py-3">Bids Logged</th>
                  <th className="px-5 py-3">Auction Duration</th>
                  <th className="px-5 py-3 font-mono">Won At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {results.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-900/45">
                    <td className="px-5 py-3 font-semibold text-slate-100">{row.winnerName}</td>
                    <td className="px-5 py-3 text-slate-400 font-mono">{row.winnerEmail}</td>
                    <td className="px-5 py-3 text-slate-400 max-w-xs truncate">{row.productName}</td>
                    <td className="px-5 py-3 font-mono font-bold text-amber-400">₹{row.winningBid.toLocaleString()}</td>
                    <td className="px-5 py-3 text-slate-300 font-mono">{row.totalBids} bids</td>
                    <td className="px-5 py-3 text-slate-400">{row.duration}</td>
                    <td className="px-5 py-3 text-slate-400 font-mono">{new Date(row.wonAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}


      {/* ==================================== */}
      {/* MODALS */}
      {/* ==================================== */}

      {/* Product Create/Edit Modal */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" id="product-modal">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative">
            <h3 className="text-base font-bold text-slate-100 mb-4 flex items-center gap-2 font-sans tracking-tight">
              <Package className="text-amber-500 w-5 h-5" />
              {editingProduct ? "Modify Product Details" : "Add Asset to Catalog"}
            </h3>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Product Title</label>
                <input
                  type="text"
                  required
                  value={productForm.product_name}
                  onChange={(e) => setProductForm((p) => ({ ...p, product_name: e.target.value }))}
                  placeholder="e.g. Vintage 1970 Gibson Les Paul"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Category</label>
                  <select
                    value={productForm.category}
                    onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs outline-none cursor-pointer"
                  >
                    <option value="Luxury Watches">Luxury Watches</option>
                    <option value="Collectibles">Collectibles</option>
                    <option value="Sports Memorabilia">Sports Memorabilia</option>
                    <option value="Fine Art">Fine Art</option>
                    <option value="Antiques">Antiques</option>
                    <option value="Electronics">Electronics</option>
                  </select>
                </div>

                <div>
                  <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Starting Price (INR)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={productForm.base_price}
                    onChange={(e) => setProductForm((p) => ({ ...p, base_price: Number(e.target.value) }))}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs font-mono outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block">Product Description</label>
                  <button
                    type="button"
                    onClick={handleSuggestDescription}
                    disabled={isGeneratingAiDesc || !productForm.product_name}
                    className="flex items-center gap-1 text-xxs font-bold text-amber-400 hover:text-amber-300 bg-amber-950/30 px-2.5 py-1 rounded-md border border-amber-900/40 cursor-pointer disabled:opacity-50 disabled:pointer-events-none transition-colors"
                  >
                    {isGeneratingAiDesc ? (
                      <>
                        <Cpu className="w-3.5 h-3.5 animate-spin" /> Suggesting...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 animate-pulse" /> Write with Gemini AI
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  required
                  rows={4}
                  value={productForm.description}
                  onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe legacy, features, signatures, and authentication metrics..."
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs outline-none leading-relaxed"
                />
              </div>

              <div>
                <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Product Image URL</label>
                <div className="relative">
                  <ImageIcon className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                  <input
                    type="url"
                    value={productForm.image}
                    onChange={(e) => setProductForm((p) => ({ ...p, image: e.target.value }))}
                    placeholder="https://images.unsplash.com/photo-..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl pl-9 pr-3 py-2.5 text-xs outline-none"
                  />
                </div>
                <p className="text-xxs text-slate-500 mt-1 font-mono">
                  Leave empty to auto-seed with a premium default backdrop image.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-white border border-slate-800 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs cursor-pointer shadow-md"
                >
                  {editingProduct ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Auction Scheduler Modal */}
      {isAuctionModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" id="auction-modal">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <h3 className="text-base font-bold text-slate-100 mb-4 flex items-center gap-2 font-sans tracking-tight">
              <Compass className="text-amber-500 w-5 h-5" />
              Schedule New Auction
            </h3>

            <form onSubmit={handleSaveAuction} className="space-y-4">
              <div>
                <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Select Catalog Item</label>
                <select
                  required
                  value={auctionForm.product_id}
                  onChange={(e) => setAuctionForm((p) => ({ ...p, product_id: e.target.value }))}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs outline-none cursor-pointer"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.product_name} (Base Price: ₹{p.base_price.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Start Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={auctionForm.start_time}
                    onChange={(e) => setAuctionForm((p) => ({ ...p, start_time: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs font-mono outline-none"
                  />
                </div>

                <div>
                  <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">End Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={auctionForm.end_time}
                    onChange={(e) => setAuctionForm((p) => ({ ...p, end_time: e.target.value }))}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs font-mono outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-4xs uppercase tracking-widest font-mono text-slate-400 block mb-1">Minimum Bid Increment (INR)</label>
                <input
                  type="number"
                  required
                  min={50}
                  value={auctionForm.minimum_increment}
                  onChange={(e) => setAuctionForm((p) => ({ ...p, minimum_increment: Number(e.target.value) }))}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-slate-200 rounded-xl p-2.5 text-xs font-mono outline-none"
                />
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-850 text-xxs text-slate-400 leading-relaxed font-mono">
                <span className="text-amber-500 font-bold block mb-0.5">System Rules Note</span>
                Scheduled auctions automatically turn ACTIVE when current local time crosses start time. Once end time triggers, bidding locks, and a winner is computed.
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAuctionModalOpen(false)}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-white border border-slate-800 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs cursor-pointer shadow-md"
                >
                  Schedule Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
