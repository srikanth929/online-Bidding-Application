import React, { useState, useEffect } from "react";
import { ArrowLeft, Gavel, ShieldCheck, Trophy, Users, TrendingUp, AlertTriangle, Coins, Award } from "lucide-react";
import Timer from "./Timer.tsx";
import { auctionApi } from "../lib/api.ts";

interface AuctionDetailPageProps {
  auctionId: string;
  onBack: () => void;
  onNotify: (text: string, type: "success" | "error" | "info") => void;
  currentUser: { id: string; email: string; role: string; full_name: string } | null;
  activeBidChangeTrigger: number; // Trigger reload when SSE notifies new bid
}

export default function AuctionDetailPage({
  auctionId,
  onBack,
  onNotify,
  currentUser,
  activeBidChangeTrigger
}: AuctionDetailPageProps) {
  const [auction, setAuction] = useState<any | null>(null);
  const [bids, setBids] = useState<any[]>([]);
  const [bidValue, setBidValue] = useState<number>(0);
  const [hasJoined, setHasJoined] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAuctionDetails();
  }, [auctionId, activeBidChangeTrigger]);

  const loadAuctionDetails = async () => {
    try {
      const data = await auctionApi.getDetails(auctionId);
      setAuction(data);
      setBids(data.bids || []);
      
      // Compute correct initial input bid value
      const minNext = data.minNextBid || 0;
      setBidValue(minNext);

      // Check if buyer has joined this session (mock state, auto-join or check local preference)
      const joinedState = localStorage.getItem(`joined_auction_${auctionId}_${currentUser?.id}`);
      setHasJoined(!!joinedState);
    } catch (err: any) {
      onNotify(err.message || "Failed to load auction details.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinAuction = () => {
    if (!currentUser) {
      onNotify("You must be registered and logged in to join an auction.", "error");
      return;
    }
    if (currentUser.role !== "Buyer") {
      onNotify("Administrators cannot join auctions as active bidders.", "error");
      return;
    }
    localStorage.setItem(`joined_auction_${auctionId}_${currentUser.id}`, "true");
    setHasJoined(true);
    onNotify("Successfully joined the live auction. Ready to place bids!", "success");
  };

  const handlePlaceBid = async (amount: number) => {
    if (!currentUser) {
      onNotify("Please login to participate.", "error");
      return;
    }
    if (!hasJoined) {
      onNotify("Please join the auction lobby first before placing a bid.", "info");
      return;
    }

    try {
      await auctionApi.placeBid(auctionId, amount);
      onNotify(`Your bid of ₹${amount.toLocaleString()} was logged successfully!`, "success");
      
      // Reload details immediately
      loadAuctionDetails();
    } catch (err: any) {
      onNotify(err.message || "Could not place bid.", "error");
    }
  };

  const handleCustomBidSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handlePlaceBid(bidValue);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 space-y-4" id="detail-loading">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-mono text-slate-500">Loading live auction board...</p>
      </div>
    );
  }

  if (!auction || !auction.product) {
    return (
      <div className="text-center p-12 space-y-4" id="detail-error">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto" />
        <h3 className="text-lg font-bold text-slate-200">Auction not found</h3>
        <button onClick={onBack} className="text-sm text-amber-500 hover:underline">
          Go Back
        </button>
      </div>
    );
  }

  const product = auction.product;
  const isExpired = auction.status === "CLOSED" || new Date(auction.end_time).getTime() <= Date.now();

  return (
    <div className="space-y-6" id={`auction-detail-${auctionId}`}>
      {/* Back to feed navigation */}
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white transition-colors duration-200 cursor-pointer"
        id="btn-back-to-feed"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </button>

      {/* Grid of details: Product Showcase vs Bidding Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8" id="detail-layout-grid">
        
        {/* Left Side: Product Image & Descriptions (7 cols) */}
        <div className="lg:col-span-7 space-y-6" id="detail-showcase">
          <div className="bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden shadow-xl">
            {/* Main Product Frame */}
            <div className="relative h-96 bg-slate-900">
              <img
                src={product.image}
                alt={product.product_name}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <span className="absolute top-4 left-4 bg-slate-950/80 border border-slate-800 backdrop-blur-md text-xs font-mono uppercase font-bold text-slate-300 px-3 py-1.5 rounded-lg">
                {product.category}
              </span>
            </div>

            {/* Title & Narrative content */}
            <div className="p-6 space-y-4">
              <div className="space-y-1">
                <h1 className="text-xl sm:text-2xl font-bold text-slate-100 font-sans tracking-tight">
                  {product.product_name}
                </h1>
                <p className="text-xxs text-slate-500 font-mono uppercase tracking-wider flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Authenticated Catalog Asset • ID: {product.id}
                </p>
              </div>

              <div className="h-px bg-slate-900"></div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider font-mono text-slate-400">Description</h3>
                <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">
                  {product.description}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Live Auction Engine (5 cols) */}
        <div className="lg:col-span-5 space-y-6" id="detail-engine">
          {/* Winner Banner if closed */}
          {isExpired && auction.winner && (
            <div className="bg-gradient-to-br from-emerald-950/50 to-teal-950/20 border border-emerald-500 p-5 rounded-2xl shadow-xl flex items-start gap-4" id="winner-banner">
              <div className="p-3 bg-emerald-500 text-slate-950 rounded-xl">
                <Trophy className="w-6 h-6 stroke-[2]" />
              </div>
              <div className="space-y-1">
                <span className="text-xxs font-mono uppercase font-bold text-emerald-400">Auction Settle Notification</span>
                <h3 className="text-sm font-bold text-slate-100 leading-snug">
                  {auction.winner.buyer_name} Won this Item!
                </h3>
                <p className="text-xs text-slate-400 font-mono">
                  Final Hammer price: <strong className="text-emerald-400">₹{auction.winner.winning_amount.toLocaleString()}</strong>
                </p>
              </div>
            </div>
          )}

          {/* Settle Announcement if expired but no bids */}
          {isExpired && !auction.winner && (
            <div className="bg-slate-950 border border-slate-900 p-5 rounded-2xl text-center space-y-2" id="unsuccessful-banner">
              <AlertTriangle className="w-8 h-8 text-slate-500 mx-auto" />
              <h3 className="text-sm font-bold text-slate-300">Auction Ended Unsuccessfully</h3>
              <p className="text-xs text-slate-500">
                No active bids were logged prior to the countdown expiration.
              </p>
            </div>
          )}

          {/* Main bidding controller */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl" id="bid-control-panel">
            {/* Header context: Status & Timers */}
            <div className="flex items-center justify-between gap-4 border-b border-slate-900 pb-4">
              <div>
                <span className="text-4xs uppercase tracking-widest font-mono text-slate-500 block">Status</span>
                <span className={`text-xs font-mono font-bold uppercase ${
                  auction.status === "ACTIVE" ? "text-amber-400 animate-pulse" : "text-slate-400"
                }`}>
                  ● {auction.status}
                </span>
              </div>

              {!isExpired && (
                <div className="text-right">
                  <Timer endTime={auction.end_time} compact={true} />
                </div>
              )}
            </div>

            {/* Financial Status Ledger */}
            <div className="grid grid-cols-2 gap-4" id="ledger-stats">
              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-900">
                <span className="text-4xs uppercase tracking-widest font-mono text-slate-500 block mb-0.5">Base Starting Price</span>
                <span className="text-sm font-mono font-bold text-slate-300">
                  ₹{product.base_price.toLocaleString()}
                </span>
              </div>

              <div className="p-4 bg-slate-900/60 rounded-xl border border-slate-900">
                <span className="text-4xs uppercase tracking-widest font-mono text-slate-500 block mb-0.5">
                  {isExpired ? "Final Hammer Price" : "Highest Bid Price"}
                </span>
                <span className="text-base font-mono font-bold text-amber-400">
                  ₹{auction.currentHighestBid.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Multiplier/Meta Stats */}
            <div className="grid grid-cols-2 gap-4 text-center border-y border-slate-900 py-3 text-xxs font-mono text-slate-400" id="meta-stats">
              <div className="flex items-center justify-center gap-1">
                <Users className="w-3.5 h-3.5 text-slate-500" />
                <span>Participants: <strong className="text-slate-200">{auction.participantsCount || 0}</strong></span>
              </div>
              <div className="flex items-center justify-center gap-1 border-l border-slate-900">
                <TrendingUp className="w-3.5 h-3.5 text-slate-500" />
                <span>Total Bids: <strong className="text-slate-200">{bids.length}</strong></span>
              </div>
            </div>

            {/* Bidding Buttons or Join Lobby Actions */}
            {!isExpired && (
              <div className="space-y-4" id="bidder-interaction-block">
                {!hasJoined ? (
                  <div className="space-y-3" id="join-incentive">
                    <p className="text-xxs text-center text-slate-500 leading-relaxed font-mono">
                      Only registered buyers connected to the live session can place bids. Join to participate.
                    </p>
                    <button
                      onClick={handleJoinAuction}
                      className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 text-slate-950 font-bold text-xs tracking-wide flex items-center justify-center gap-1.5 hover:shadow-lg hover:shadow-amber-500/10 transition-all duration-200 cursor-pointer"
                      id="btn-detail-join"
                    >
                      <Gavel className="w-4 h-4 stroke-[2]" />
                      Join Live Auction
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5" id="place-bids-interface">
                    {/* Prompt to place a bid */}
                    <div className="space-y-3">
                      <span className="text-4xs uppercase tracking-widest font-mono text-slate-400 block">Preset Increments</span>
                      <div className="grid grid-cols-3 gap-2" id="preset-increment-buttons">
                        <button
                          type="button"
                          onClick={() => handlePlaceBid(auction.minNextBid)}
                          className="py-2 px-3 bg-slate-900 border border-slate-800 hover:border-amber-500 hover:text-amber-400 text-slate-200 text-xxs font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          Min: +₹{auction.minimum_increment.toLocaleString()}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlaceBid(auction.currentHighestBid + auction.minimum_increment + 25000)}
                          className="py-2 px-3 bg-slate-900 border border-slate-800 hover:border-amber-500 hover:text-amber-400 text-slate-200 text-xxs font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          +₹{(auction.minimum_increment + 25000).toLocaleString()}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlaceBid(auction.currentHighestBid + auction.minimum_increment + 100000)}
                          className="py-2 px-3 bg-slate-900 border border-slate-800 hover:border-amber-500 hover:text-amber-400 text-slate-200 text-xxs font-bold rounded-lg transition-colors cursor-pointer"
                        >
                          +₹{(auction.minimum_increment + 100000).toLocaleString()}
                        </button>
                      </div>
                    </div>

                    {/* Custom Bid form */}
                    <form onSubmit={handleCustomBidSubmit} className="space-y-2" id="custom-bid-form">
                      <div className="flex items-center justify-between">
                        <label className="text-4xs uppercase tracking-widest font-mono text-slate-400">Custom Bid Amount (INR)</label>
                        <span className="text-xxs font-mono text-slate-500">
                          Min Req: ₹{auction.minNextBid.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <div className="relative flex-grow">
                          <Coins className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                          <input
                            type="number"
                            required
                            min={auction.minNextBid}
                            value={bidValue}
                            onChange={(e) => setBidValue(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 text-slate-100 font-mono font-semibold text-xs rounded-xl pl-10 pr-4 py-2.5 outline-none"
                          />
                        </div>
                        <button
                          type="submit"
                          className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs flex items-center gap-1 shadow-md cursor-pointer"
                        >
                          Place Custom Bid
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* Timer Expired, Close Message */}
            {isExpired && (
              <div className="p-4 bg-slate-900 rounded-xl border border-slate-900 text-center" id="expired-block">
                <p className="text-xxs font-mono text-slate-500 leading-relaxed uppercase tracking-wider">
                  Bidding locks permanently after expiration timer hits 00:00:00. This session is concluded.
                </p>
              </div>
            )}
          </div>

          {/* Bid History (Gravel details) */}
          <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 space-y-4 shadow-xl" id="bids-history-board">
            <h3 className="text-xs font-semibold uppercase tracking-wider font-mono text-slate-400 flex items-center gap-1.5">
              <Gavel className="w-4 h-4 text-slate-500" />
              Live Bid Ledger History
            </h3>

            {bids.length === 0 ? (
              <div className="text-center p-6 text-slate-600 font-mono text-xxs" id="empty-bids">
                No bids placed yet. Be the first to place a bid!
              </div>
            ) : (
              <div className="overflow-hidden overflow-y-auto max-h-[220px]" id="bids-scroll-frame">
                <table className="min-w-full text-slate-300 text-left text-xxs" id="bid-history-table">
                  <thead className="sticky top-0 bg-slate-950 text-slate-500 border-b border-slate-900">
                    <tr>
                      <th className="py-2 font-mono uppercase tracking-wider">Bidder</th>
                      <th className="py-2 font-mono uppercase tracking-wider">Bid Amount</th>
                      <th className="py-2 font-mono uppercase tracking-wider">Timestamp</th>
                      <th className="py-2 font-mono uppercase tracking-wider text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/60 font-mono">
                    {bids.map((bid, index) => (
                      <tr key={bid.id} className="hover:bg-slate-900/20">
                        <td className="py-2 text-slate-200 font-sans font-semibold">{bid.buyer_name || "Buyer"}</td>
                        <td className="py-2 text-slate-300">₹{bid.bid_amount.toLocaleString()}</td>
                        <td className="py-2 text-slate-500">
                          {new Date(bid.bid_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-2 text-right">
                          <span className={`text-3xs font-bold font-mono uppercase px-1.5 py-0.5 rounded-md ${
                            index === 0 
                              ? isExpired ? "bg-emerald-950/40 text-emerald-400" : "bg-emerald-950/40 text-emerald-400 animate-pulse"
                              : "bg-rose-950/20 text-rose-500"
                          }`}>
                            {index === 0 ? isExpired ? "Winner" : "Highest" : "Outbid"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
