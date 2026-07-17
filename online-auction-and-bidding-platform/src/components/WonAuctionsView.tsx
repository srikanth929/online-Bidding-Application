import React, { useState, useEffect } from "react";
import { Trophy, Gift, ArrowUpRight, ShieldCheck, Mail } from "lucide-react";
import { auctionApi } from "../lib/api.ts";

interface WonAuctionsViewProps {
  onNotify: (text: string, type: "success" | "error" | "info") => void;
}

export default function WonAuctionsView({ onNotify }: WonAuctionsViewProps) {
  const [wins, setWins] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadWins();
  }, []);

  const loadWins = async () => {
    try {
      const data = await auctionApi.getWonAuctions();
      setWins(data);
    } catch (err: any) {
      onNotify(err.message || "Failed to load won auctions.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTriggerInvoice = (win: any) => {
    onNotify(`Securing certified payment slip for ${win.productName}. Email invoice dispatch pending.`, "success");
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 space-y-4" id="wins-loading">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-mono text-slate-500">Retrieving completed items...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="won-auctions-view">
      <div>
        <h1 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
          <Trophy className="text-yellow-400 w-5 h-5 animate-bounce [animation-duration:3s]" /> Won Collectible Assets
        </h1>
        <p className="text-xs text-slate-400">
          Congratulations! Review your successfully won luxury assets and proceed with courier transit or certified invoices.
        </p>
      </div>

      {wins.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 rounded-2xl bg-slate-950 border border-slate-900 text-center space-y-4" id="wins-empty">
          <Gift className="w-10 h-10 text-slate-600 stroke-[1.5]" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-300">Trophy case is empty</h3>
            <p className="text-xs text-slate-500">
              Participate in live bid auctions. If you maintain the highest bid until the timer reaches zero, you win the item!
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6" id="wins-grid">
          {wins.map((w) => (
            <div
              key={w.id}
              className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-xl hover:shadow-yellow-500/5 transition-all duration-300 flex flex-col md:flex-row"
              id={`win-card-${w.id}`}
            >
              {/* Product Thumbnail */}
              <div className="h-40 md:h-auto md:w-1/3 bg-slate-900 relative">
                <img
                  src={w.productImage}
                  alt={w.productName}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <span className="absolute top-2.5 left-2.5 bg-yellow-500 text-slate-950 text-4xs font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                  Winner
                </span>
              </div>

              {/* Content Panel */}
              <div className="p-5 flex-grow flex flex-col justify-between space-y-4 md:w-2/3">
                <div className="space-y-1.5">
                  <span className="text-xxs font-mono uppercase text-slate-400 block">{w.category}</span>
                  <h3 className="text-sm font-bold text-slate-100 tracking-tight leading-snug">
                    {w.productName}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xxs font-mono text-slate-500">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    Hammer Price: <strong className="text-yellow-400">₹{w.winningAmount.toLocaleString()}</strong>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-900">
                  <button
                    onClick={() => handleTriggerInvoice(w)}
                    className="flex-grow py-2 px-3 bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-bold rounded-xl text-xxs flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Mail className="w-3 h-3 stroke-[2]" /> Request Invoice
                  </button>
                  <span className="text-xxs font-mono text-slate-500 uppercase tracking-widest block bg-slate-900 px-2.5 py-2 rounded-xl border border-slate-850">
                    Settle ID: {w.id.slice(0, 8)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
