import React, { useState, useEffect } from "react";
import { Compass, Clock, CheckCircle2, Search, Filter, ArrowUpRight, ShieldAlert, Award } from "lucide-react";
import Timer from "./Timer.tsx";

interface BuyerDashboardProps {
  auctions: any[];
  onJoinAuction: (id: string) => void;
  onRefresh: () => void;
}

export default function BuyerDashboard({ auctions, onJoinAuction, onRefresh }: BuyerDashboardProps) {
  const [activeTab, setActiveTab] = useState<"ACTIVE" | "UPCOMING" | "CLOSED">("ACTIVE");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Get unique categories for filtering
  const categories = ["All", ...Array.from(new Set(auctions.map((auc) => auc.product?.category).filter(Boolean)))];

  // Filter auctions based on Tab, Search Query, and Category
  const filteredAuctions = auctions.filter((auc) => {
    const matchesTab = auc.status === activeTab;
    const matchesSearch =
      auc.product?.product_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      auc.product?.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || auc.product?.category === selectedCategory;

    return matchesTab && matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-8" id="buyer-dashboard-view">
      {/* Hero Welcome banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-950 to-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl" id="dashboard-hero">
        <div className="space-y-2 max-w-xl text-center md:text-left">
          <span className="text-xxs uppercase font-bold tracking-widest text-amber-500 font-mono bg-amber-950/30 px-2.5 py-1 rounded-md border border-amber-900/40">
            Premium Live Bidding
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-100 tracking-tight">
            Discover Exquisite & Collectible Masterpieces
          </h1>
          <p className="text-sm text-slate-400">
            Participate in real-time certified auctions. Place instant bids, monitor historical bids, and secure high-value assets securely.
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="flex-shrink-0 flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700 transition-all duration-200 text-sm font-semibold cursor-pointer shadow-lg"
          id="btn-refresh-auctions"
        >
          <Compass className="w-4 h-4 animate-spin [animation-duration:10s]" />
          Refresh Feed
        </button>
      </div>

      {/* Tabs and Filtering Control Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5" id="control-panel">
        {/* Status Tabs */}
        <div className="flex bg-slate-950 p-1.5 rounded-xl border border-slate-800 w-fit self-start" id="auction-status-tabs">
          <button
            onClick={() => setActiveTab("ACTIVE")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
              activeTab === "ACTIVE"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10"
                : "text-slate-400 hover:text-slate-200"
            }`}
            id="tab-active"
          >
            <Clock className="w-3.5 h-3.5" />
            Live Auctions
          </button>
          <button
            onClick={() => setActiveTab("UPCOMING")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
              activeTab === "UPCOMING"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10"
                : "text-slate-400 hover:text-slate-200"
            }`}
            id="tab-upcoming"
          >
            <Compass className="w-3.5 h-3.5" />
            Upcoming
          </button>
          <button
            onClick={() => setActiveTab("CLOSED")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
              activeTab === "CLOSED"
                ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10"
                : "text-slate-400 hover:text-slate-200"
            }`}
            id="tab-closed"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Closed
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row items-stretch gap-3 flex-grow md:max-w-xl" id="filters-container">
          {/* Search Box */}
          <div className="relative flex-grow">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by product name or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 text-slate-200 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-4 py-2 text-sm outline-none transition-colors duration-200"
              id="search-input"
            />
          </div>

          {/* Category Dropdown */}
          <div className="relative">
            <Filter className="absolute left-3 top-2.5 w-4 h-4 text-slate-500 pointer-events-none" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-slate-950 text-slate-200 border border-slate-800 focus:border-amber-500 rounded-xl pl-9 pr-8 py-2 text-sm outline-none transition-colors duration-200 appearance-none cursor-pointer min-w-[130px]"
              id="category-dropdown"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grid of Auctions */}
      {filteredAuctions.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 rounded-2xl bg-slate-950 border border-slate-900 text-center space-y-4" id="empty-auctions">
          <ShieldAlert className="w-12 h-12 text-slate-600 stroke-[1.5]" />
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-300">No auctions found</h3>
            <p className="text-sm text-slate-500 max-w-sm">
              We couldn't find any {activeTab.toLowerCase()} auctions matching your criteria. Try adjusting your filters or search term.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="auctions-grid">
          {filteredAuctions.map((auc) => {
            const product = auc.product;
            if (!product) return null;

            return (
              <div
                key={auc.id}
                className="group bg-slate-950 border border-slate-800 hover:border-amber-500/40 rounded-2xl overflow-hidden flex flex-col shadow-lg hover:shadow-amber-500/5 transition-all duration-300"
                id={`auction-card-${auc.id}`}
              >
                {/* Product Image Panel */}
                <div className="relative h-48 overflow-hidden bg-slate-900">
                  <img
                    src={product.image}
                    alt={product.product_name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    referrerPolicy="no-referrer"
                  />
                  {/* Category overlay */}
                  <span className="absolute top-3 left-3 bg-slate-950/80 border border-slate-800/60 backdrop-blur-md text-xxs font-mono uppercase font-bold tracking-wider text-slate-300 px-2.5 py-1 rounded-md">
                    {product.category}
                  </span>

                  {/* Top-right Timer countdown Overlay */}
                  {auc.status === "ACTIVE" && (
                    <div className="absolute top-3 right-3">
                      <Timer endTime={auc.end_time} compact={true} />
                    </div>
                  )}
                </div>

                {/* Card Content details */}
                <div className="p-5 flex-grow flex flex-col justify-between space-y-5">
                  <div className="space-y-2">
                    <h3 className="font-sans font-bold text-base text-slate-200 tracking-tight group-hover:text-amber-400 transition-colors duration-200 line-clamp-1">
                      {product.product_name}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2 h-8 leading-relaxed">
                      {product.description}
                    </p>
                  </div>

                  {/* Bidding context fields */}
                  <div className="grid grid-cols-2 gap-3 p-3 bg-slate-900/60 rounded-xl border border-slate-900" id="bid-parameters">
                    <div>
                      <span className="text-4xs uppercase tracking-widest font-mono text-slate-500 block">Base Price</span>
                      <span className="text-xs font-mono font-semibold text-slate-300">
                        ₹{product.base_price.toLocaleString()}
                      </span>
                    </div>

                    <div>
                      <span className="text-4xs uppercase tracking-widest font-mono text-slate-500 block">
                        {auc.status === "CLOSED" ? "Final Bid" : "Highest Bid"}
                      </span>
                      <span className="text-sm font-mono font-bold text-amber-400">
                        ₹{auc.currentHighestBid.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Participants & Status footer */}
                  <div className="flex items-center justify-between text-xxs font-mono text-slate-400 border-t border-slate-900 pt-4" id="card-footer">
                    <span>
                      {auc.status === "ACTIVE" ? (
                        <>
                          Participants: <strong className="text-slate-200">{auc.participantsCount || 0}</strong>
                        </>
                      ) : auc.status === "UPCOMING" ? (
                        <>
                          Starts: <strong className="text-slate-200">{new Date(auc.start_time).toLocaleDateString()}</strong>
                        </>
                      ) : (
                        <span className="flex items-center gap-1 text-emerald-500">
                          <Award className="w-3.5 h-3.5" />
                          Auction Completed
                        </span>
                      )}
                    </span>

                    <span>
                      Bids: <strong className="text-slate-200">{auc.bidsCount || 0}</strong>
                    </span>
                  </div>

                  {/* Action Join Button */}
                  <button
                    onClick={() => onJoinAuction(auc.id)}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold tracking-wide transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer ${
                      auc.status === "ACTIVE"
                        ? "bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 hover:shadow-lg hover:shadow-amber-500/10 font-bold"
                        : auc.status === "UPCOMING"
                        ? "bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white"
                        : "bg-slate-900 border border-slate-900 text-slate-400 hover:bg-slate-850"
                    }`}
                    id={`btn-join-auction-${auc.id}`}
                  >
                    {auc.status === "ACTIVE" ? (
                      <>
                        Join & Bid <ArrowUpRight className="w-3.5 h-3.5" />
                      </>
                    ) : auc.status === "UPCOMING" ? (
                      "View Details (Starts Soon)"
                    ) : (
                      "Inspect Completed Auction"
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
