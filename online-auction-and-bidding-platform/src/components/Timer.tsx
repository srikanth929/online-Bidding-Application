import React, { useState, useEffect } from "react";
import { Clock } from "lucide-react";

interface TimerProps {
  endTime: string;
  onExpire?: () => void;
  className?: string;
  compact?: boolean;
}

export default function Timer({ endTime, onExpire, className = "", compact = false }: TimerProps) {
  const [timeLeft, setTimeLeft] = useState<{
    hours: string;
    minutes: string;
    seconds: string;
    isExpired: boolean;
  }>({ hours: "00", minutes: "00", seconds: "00", isExpired: false });

  useEffect(() => {
    function calculateTime() {
      const difference = new Date(endTime).getTime() - Date.now();
      
      if (difference <= 0) {
        if (!timeLeft.isExpired) {
          setTimeLeft({ hours: "00", minutes: "00", seconds: "00", isExpired: true });
          if (onExpire) onExpire();
        }
        return;
      }

      const totalSeconds = Math.floor(difference / 1000);
      const hrs = Math.floor(totalSeconds / 3600);
      const mins = Math.floor((totalSeconds % 3600) / 60);
      const secs = totalSeconds % 60;

      setTimeLeft({
        hours: hrs.toString().padStart(2, "0"),
        minutes: mins.toString().padStart(2, "0"),
        seconds: secs.toString().padStart(2, "0"),
        isExpired: false
      });
    }

    calculateTime();
    const interval = setInterval(calculateTime, 1000);

    return () => clearInterval(interval);
  }, [endTime, onExpire]);

  if (timeLeft.isExpired) {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-bold uppercase bg-rose-950/40 text-rose-400 border border-rose-850/50 ${className}`}>
        Closed
      </span>
    );
  }

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-amber-950/40 text-amber-400 border border-amber-850/50 ${className}`}>
        <Clock className="w-3.5 h-3.5 animate-pulse text-amber-400" />
        {timeLeft.hours}:{timeLeft.minutes}:{timeLeft.seconds}
      </span>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-1.5 p-3 rounded-xl bg-slate-900 border border-slate-800 ${className}`} id="countdown-timer">
      <div className="text-xxs uppercase tracking-wider font-mono font-bold text-slate-400 flex items-center gap-1">
        <Clock className="w-3 h-3 text-amber-500 animate-spin [animation-duration:8s]" />
        Auction Ends In
      </div>
      <div className="flex items-center gap-2" id="timer-numbers">
        <div className="flex flex-col items-center">
          <span className="text-xl font-mono font-bold bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800 text-slate-100 min-w-[2.5rem] text-center" id="timer-hours">
            {timeLeft.hours}
          </span>
          <span className="text-4xs uppercase tracking-widest text-slate-500 font-mono mt-1">Hrs</span>
        </div>
        <span className="text-amber-500 font-mono font-bold text-lg -mt-4">:</span>
        <div className="flex flex-col items-center">
          <span className="text-xl font-mono font-bold bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800 text-slate-100 min-w-[2.5rem] text-center" id="timer-minutes">
            {timeLeft.minutes}
          </span>
          <span className="text-4xs uppercase tracking-widest text-slate-500 font-mono mt-1">Min</span>
        </div>
        <span className="text-amber-500 font-mono font-bold text-lg -mt-4">:</span>
        <div className="flex flex-col items-center">
          <span className="text-xl font-mono font-bold bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800 text-slate-100 min-w-[2.5rem] text-center text-amber-400" id="timer-seconds">
            {timeLeft.seconds}
          </span>
          <span className="text-4xs uppercase tracking-widest text-slate-500 font-mono mt-1">Sec</span>
        </div>
      </div>
    </div>
  );
}
