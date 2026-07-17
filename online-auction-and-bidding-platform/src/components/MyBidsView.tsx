import React, { useState, useEffect } from "react";
import { Gavel, TrendingUp, AlertCircle, ArrowUpRight } from "lucide-react";
import { auctionApi } from "../lib/api.ts";

interface MyBidsViewProps {
  onJoinAuction: (id: string) => void;
  onNotify: (text: string, type: "success" | "error" | "info") => void;
}

export default function MyBidsView({ onJoinAuction, onNotify }: MyBidsViewProps) {
  const [bids, setBids] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadMyBids();
  }, []);

  const loadMyBids = async () => {
    try {
      const data = await auctionApi.getMyBids();
      setBids(data);
    } catch (err: any) {
      onNotify(err.message || "Failed to load your bids.", "error");
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 space-y-4" id="mybids-loading">
        <div className="w-10 h-10 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-mono text-slate-500">Retrieving bid logs...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="my-bids-view">
      <div>
        <h1 className="text-xl font-bold text-slate-100 tracking-tight flex items-center gap-2">
          <Gavel className="text-amber-500 w-5 h-5" /> My Bidding Ledger
        </h1>
        <p className="text-xs text-slate-400">
          Monitor your active, outbid, won, or lost bids on live and settled auctions in real-time.
        </p>
      </div>

      {bids.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 rounded-2xl bg-slate-950 border border-slate-900 text-center space-y-4" id="mybids-empty">
          <AlertCircle className="w-10 h-10 text-slate-600 stroke-[1.5]" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-slate-300">No bids placed yet</h3>
            <p className="text-xs text-slate-500">
              Browse the live feed, select a high-value asset, and join the lobby to log your first bid.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-slate-950 border border-slate-900 rounded-2xl overflow-hidden shadow-xl overflow-x-auto">
          <table className="min-w-full text-slate-300 text-left text-xs" id="mybids-table">
            <thead className="bg-slate-900 text-slate-400 uppercase font-mono tracking-wider font-semibold border-b border-slate-800">
              <tr>
                <th className="px-5 py-3">Auction Name</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Bid Amount</th>
                <th className="px-5 py-3">Logging Time</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Lobby Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/60">
              {bids.map((b) => (
                <tr key={b.id} className="hover:bg-slate-900/20">
                  <td className="px-5 py-3 font-semibold text-slate-100 max-w-xs truncate">{b.productName}</td>
                  <td className="px-5 py-3">
                    <span className="bg-slate-900 text-slate-400 border border-slate-800 px-2.5 py-0.5 rounded-full text-3xs">
                      {b.category}
                    </span>
                  </td>
                  <td className="px-5 py-3 font-mono font-medium">₹{b.bidAmount.toLocaleString()}</td>
                  <td className="px-5 py-3 text-slate-500 font-mono">
                    {new Date(b.bidTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`text-3xs font-bold font-mono uppercase px-2 py-0.5 rounded-md border ${
                        b.status === "Winning"
                          ? "bg-emerald-950/40 text-emerald-400 border-emerald-900"
                          : b.status === "Won"
                          ? "bg-yellow-950/40 text-yellow-400 border-yellow-900"
                          : b.status === "Outbid"
                          ? "bg-rose-950/40 text-rose-400 border-rose-900"
                          : "bg-slate-900 text-slate-500 border-slate-800"
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button
                      onClick={() => onJoinAuction(b.id.split("-")[1] || "a1")} // fallback or correct link
                      className="inline-flex items-center gap-1 text-3xs font-bold text-amber-500 hover:text-amber-400 hover:underline cursor-pointer"
                      id={`btn-mybids-link-${b.id}`}
                    >
                      Go to Lobby <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
