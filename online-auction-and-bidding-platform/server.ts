import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import jwt from "jsonwebtoken";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { AppDatabase, User, Product, Auction, Bid, Winner, DashboardStats } from "./src/types.js";

// Ensure we have dotenv loaded
import dotenv from "dotenv";
dotenv.config();

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), "db.json");
const JWT_SECRET = process.env.JWT_SECRET || "super_secret_auction_token_key_12349876";

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Middleware
app.use(express.json());

// Helper function to read database
function readDB(): AppDatabase {
  try {
    if (!fs.existsSync(DB_FILE)) {
      // Return empty database schema if file not found (though we pre-seeded)
      return { users: [], products: [], auctions: [], bids: [], winners: [] };
    }
    const rawData = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(rawData);
  } catch (err) {
    console.error("Error reading db.json:", err);
    return { users: [], products: [], auctions: [], bids: [], winners: [] };
  }
}

// Helper function to write database
function writeDB(data: AppDatabase) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing db.json:", err);
  }
}

// Active clients for SSE (Server-Sent Events) updates
let sseClients: Response[] = [];

// Broadcast function for real-time bid updates & timer state shifts
function broadcastUpdate(payload: any) {
  console.log("Broadcasting SSE event:", payload.type);
  const dataString = `data: ${JSON.stringify(payload)}\n\n`;
  sseClients.forEach((client) => {
    try {
      client.write(dataString);
    } catch (e) {
      // Ignore dead connections, they will be removed on close
    }
  });
}

// Authenticated request custom type
interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: "Buyer" | "Admin";
    full_name: string;
    status: "Active" | "Suspended";
  };
}

// Authentication Middleware
function authenticateJWT(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Access denied. Token missing." });
  }

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    
    // Check if user is still in database and not suspended
    const db = readDB();
    const user = db.users.find(u => u.id === decoded.id);
    
    if (!user) {
      return res.status(401).json({ error: "User no longer exists." });
    }
    
    if (user.status === "Suspended") {
      return res.status(403).json({ error: "Your account is suspended. Contact administrator." });
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      full_name: user.full_name,
      status: user.status
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token." });
  }
}

// Admin only gatekeeper
function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== "Admin") {
    return res.status(403).json({ error: "Access denied. Admin role required." });
  }
  next();
}

// --- AUTOMATIC SERVER TIMER ENGINE ---
// Scans and processes auction transitions, declarations of winners, and state updates every 1 second
setInterval(() => {
  const db = readDB();
  const now = new Date();
  let dbChanged = false;

  db.auctions.forEach((auction) => {
    const startTime = new Date(auction.start_time);
    const endTime = new Date(auction.end_time);

    // 1. Check if UPCOMING auction should turn ACTIVE
    if (auction.status === "UPCOMING" && now >= startTime) {
      auction.status = "ACTIVE";
      dbChanged = true;
      console.log(`[Timer Engine] Auction ${auction.id} is now ACTIVE.`);
      broadcastUpdate({
        type: "AUCTION_STATUS_CHANGED",
        auctionId: auction.id,
        status: "ACTIVE"
      });
    }

    // 2. Check if ACTIVE / PAUSED auction has reached its end_time
    if ((auction.status === "ACTIVE" || auction.status === "PAUSED") && now >= endTime) {
      auction.status = "CLOSED";
      dbChanged = true;
      console.log(`[Timer Engine] Auction ${auction.id} closed automatically.`);

      // Find bids on this auction
      const auctionBids = db.bids.filter((b) => b.auction_id === auction.id);
      let highestBid: Bid | null = null;
      if (auctionBids.length > 0) {
        highestBid = auctionBids.reduce((prev, curr) => (curr.bid_amount > prev.bid_amount ? curr : prev));
      }

      if (highestBid) {
        const winnerId = `w-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        const newWinner: Winner = {
          id: winnerId,
          auction_id: auction.id,
          buyer_id: highestBid.buyer_id,
          winning_amount: highestBid.bid_amount,
          won_at: now.toISOString()
        };
        db.winners.push(newWinner);

        // Fetch display helpers
        const winningUser = db.users.find(u => u.id === highestBid?.buyer_id);
        const product = db.products.find(p => p.id === auction.product_id);

        broadcastUpdate({
          type: "AUCTION_CLOSED_WINNER",
          auctionId: auction.id,
          winnerName: winningUser?.full_name || "Unknown",
          buyerId: highestBid.buyer_id,
          winningAmount: highestBid.bid_amount,
          productName: product?.product_name || "Premium Item",
          winnerRecord: newWinner
        });
      } else {
        // No bids placed
        broadcastUpdate({
          type: "AUCTION_CLOSED_NO_BIDS",
          auctionId: auction.id
        });
      }
    }
  });

  if (dbChanged) {
    writeDB(db);
  }
}, 1000);


// ==========================================
// API ENDPOINTS
// ==========================================

// Real-Time Server Sent Events
app.get("/api/live-updates", (req: Request, res: Response) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // Prevent nginx buffering SSE streams

  // Send an initial greeting keep-alive ping
  res.write(`data: ${JSON.stringify({ type: "CONNECTED" })}\n\n`);

  sseClients.push(res);
  console.log(`[SSE Client Connected] Total clients: ${sseClients.length}`);

  req.on("close", () => {
    sseClients = sseClients.filter((client) => client !== res);
    console.log(`[SSE Client Disconnected] Total clients: ${sseClients.length}`);
  });
});

// Auth: Register
app.post("/api/auth/register", (req: Request, res: Response) => {
  const { full_name, email, mobile, address, password } = req.body;

  if (!full_name || !email || !mobile || !address || !password) {
    return res.status(400).json({ error: "All registration fields are required." });
  }

  const db = readDB();

  // Email unique check
  const exists = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(400).json({ error: "Email already registered. Please login instead." });
  }

  const newUser: User = {
    id: `u-${Date.now()}`,
    email: email.toLowerCase(),
    full_name,
    mobile,
    address,
    password, // Store as is (mock DB simple hash equivalent for our sandbox)
    role: "Buyer",
    status: "Active"
  };

  db.users.push(newUser);
  writeDB(db);

  // Auto Login the user after registration and return token
  const token = jwt.sign(
    { id: newUser.id, email: newUser.email, role: newUser.role },
    JWT_SECRET,
    { expiresIn: "10h" }
  );

  return res.status(201).json({
    message: "User registered successfully.",
    token,
    user: {
      id: newUser.id,
      email: newUser.email,
      full_name: newUser.full_name,
      role: newUser.role,
      status: newUser.status,
      mobile: newUser.mobile,
      address: newUser.address
    }
  });
});

// Auth: Login
app.post("/api/auth/login", (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const db = readDB();
  const user = db.users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
  );

  if (!user) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  if (user.status === "Suspended") {
    return res.status(403).json({ error: "Your account is suspended. Contact administrator." });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: "10h" }
  );

  return res.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      status: user.status,
      mobile: user.mobile,
      address: user.address
    }
  });
});

// Profile Management
app.get("/api/buyer/profile", authenticateJWT, (req: AuthRequest, res: Response) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.user?.id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  // Remove password from response
  const { password, ...safeUser } = user;
  return res.json(safeUser);
});

app.put("/api/buyer/profile", authenticateJWT, (req: AuthRequest, res: Response) => {
  const { full_name, mobile, address } = req.body;
  if (!full_name || !mobile || !address) {
    return res.status(400).json({ error: "All profile fields are required." });
  }

  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.user?.id);
  if (idx === -1) {
    return res.status(404).json({ error: "User not found" });
  }

  db.users[idx].full_name = full_name;
  db.users[idx].mobile = mobile;
  db.users[idx].address = address;

  writeDB(db);

  return res.json({
    message: "Profile updated successfully.",
    user: {
      id: db.users[idx].id,
      email: db.users[idx].email,
      full_name: db.users[idx].full_name,
      role: db.users[idx].role,
      status: db.users[idx].status,
      mobile: db.users[idx].mobile,
      address: db.users[idx].address
    }
  });
});

app.post("/api/buyer/change-password", authenticateJWT, (req: AuthRequest, res: Response) => {
  const { oldPassword, newPassword } = req.body;
  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: "Old and new passwords are required." });
  }

  const db = readDB();
  const idx = db.users.findIndex(u => u.id === req.user?.id);
  if (idx === -1) {
    return res.status(404).json({ error: "User not found" });
  }

  if (db.users[idx].password !== oldPassword) {
    return res.status(400).json({ error: "Incorrect current password." });
  }

  db.users[idx].password = newPassword;
  writeDB(db);

  return res.json({ message: "Password changed successfully." });
});

// Get all auctions (with populated products and current highest bids)
app.get("/api/auctions", (req: Request, res: Response) => {
  const db = readDB();
  const auctionsWithProduct = db.auctions.map((auc) => {
    const product = db.products.find((p) => p.id === auc.product_id);
    const auctionBids = db.bids.filter((b) => b.auction_id === auc.id);
    
    // Find current highest bid
    const currentHighestBid = auctionBids.length > 0 
      ? Math.max(...auctionBids.map(b => b.bid_amount)) 
      : (product?.base_price || 0);

    // Calculate number of unique participants
    const participants = new Set(auctionBids.map(b => b.buyer_id)).size;

    return {
      ...auc,
      product,
      currentHighestBid,
      minNextBid: currentHighestBid === (product?.base_price || 0) && auctionBids.length === 0
        ? (product?.base_price || 0)
        : currentHighestBid + auc.minimum_increment,
      participantsCount: participants,
      bidsCount: auctionBids.length
    };
  });

  return res.json(auctionsWithProduct);
});

// Get live auctions only
app.get("/api/auctions/live", (req: Request, res: Response) => {
  const db = readDB();
  const liveAuctions = db.auctions
    .filter((auc) => auc.status === "ACTIVE")
    .map((auc) => {
      const product = db.products.find((p) => p.id === auc.product_id);
      const auctionBids = db.bids.filter((b) => b.auction_id === auc.id);
      const currentHighestBid = auctionBids.length > 0 
        ? Math.max(...auctionBids.map(b => b.bid_amount)) 
        : (product?.base_price || 0);

      const participants = new Set(auctionBids.map(b => b.buyer_id)).size;

      return {
        ...auc,
        product,
        currentHighestBid,
        minNextBid: currentHighestBid === (product?.base_price || 0) && auctionBids.length === 0
          ? (product?.base_price || 0)
          : currentHighestBid + auc.minimum_increment,
        participantsCount: participants,
        bidsCount: auctionBids.length
      };
    });

  return res.json(liveAuctions);
});

// Single Auction details (history)
app.get("/api/auctions/:id", (req: Request, res: Response) => {
  const db = readDB();
  const auction = db.auctions.find(a => a.id === req.params.id);
  if (!auction) {
    return res.status(404).json({ error: "Auction not found." });
  }

  const product = db.products.find(p => p.id === auction.product_id);
  const rawBids = db.bids.filter(b => b.auction_id === auction.id);
  
  // Sort bids descending
  const sortedBids = rawBids
    .sort((a, b) => new Date(b.bid_time).getTime() - new Date(a.bid_time).getTime())
    .map(b => {
      const bidder = db.users.find(u => u.id === b.buyer_id);
      return {
        ...b,
        buyer_name: bidder?.full_name || "Anonymous Buyer"
      };
    });

  const currentHighestBid = sortedBids.length > 0 
    ? sortedBids[0].bid_amount 
    : (product?.base_price || 0);

  // Check if there is a winner
  const winnerRecord = db.winners.find(w => w.auction_id === auction.id);
  let winnerDetails = null;
  if (winnerRecord) {
    const winnerUser = db.users.find(u => u.id === winnerRecord.buyer_id);
    winnerDetails = {
      ...winnerRecord,
      buyer_name: winnerUser?.full_name || "Unknown Winner"
    };
  }

  return res.json({
    ...auction,
    product,
    currentHighestBid,
    minNextBid: sortedBids.length === 0
      ? (product?.base_price || 0)
      : currentHighestBid + auction.minimum_increment,
    participantsCount: new Set(rawBids.map(b => b.buyer_id)).size,
    bids: sortedBids,
    winner: winnerDetails
  });
});

// Place a Bid (Requires Buyer Role)
app.post("/api/bids", authenticateJWT, (req: AuthRequest, res: Response) => {
  const { auction_id, bid_amount } = req.body;
  const buyer_id = req.user?.id;

  if (!auction_id || !bid_amount || isNaN(Number(bid_amount))) {
    return res.status(400).json({ error: "Auction ID and numeric bid amount are required." });
  }

  if (req.user?.role !== "Buyer") {
    return res.status(403).json({ error: "Only registered Buyers can place bids." });
  }

  const db = readDB();

  // Validate Auction
  const auction = db.auctions.find((a) => a.id === auction_id);
  if (!auction) {
    return res.status(444).json({ error: "Auction not found." });
  }

  if (auction.status !== "ACTIVE") {
    return res.status(400).json({ error: `Bidding is disabled. Auction is currently ${auction.status}.` });
  }

  const now = new Date();
  if (now > new Date(auction.end_time)) {
    return res.status(400).json({ error: "Bidding closed. The timer has already expired." });
  }

  const product = db.products.find((p) => p.id === auction.product_id);
  const basePrice = product?.base_price || 0;

  // Find existing bids to verify highest bid
  const existingBids = db.bids.filter((b) => b.auction_id === auction_id);
  const currentHighestBid = existingBids.length > 0 
    ? Math.max(...existingBids.map((b) => b.bid_amount)) 
    : 0;

  // Bid Rules check
  const amountNum = Number(bid_amount);

  if (existingBids.length === 0) {
    // No bids placed yet: must be >= base_price
    if (amountNum < basePrice) {
      return res.status(400).json({ error: `Bid must be at least the starting price of ₹${basePrice.toLocaleString()}.` });
    }
  } else {
    // Current bid is higher than 0: must be >= highest_bid + increment
    const minimumAllowed = currentHighestBid + auction.minimum_increment;
    if (amountNum < minimumAllowed) {
      return res.status(400).json({
        error: `Your bid is too low. Minimum allowed next bid is ₹${minimumAllowed.toLocaleString()} (Highest: ₹${currentHighestBid.toLocaleString()} + Increment: ₹${auction.minimum_increment.toLocaleString()}).`
      });
    }
  }

  // Bid is accepted!
  const newBid: Bid = {
    id: `b-${Date.now()}`,
    buyer_id: buyer_id!,
    auction_id,
    bid_amount: amountNum,
    bid_time: now.toISOString()
  };

  db.bids.push(newBid);
  writeDB(db);

  // Broadcast the update immediately via Server-Sent Events to keep every bidder in sync
  broadcastUpdate({
    type: "NEW_BID",
    auctionId: auction_id,
    bidAmount: amountNum,
    bidTime: newBid.bid_time,
    buyerName: req.user?.full_name || "Anonymous",
    buyerId: buyer_id
  });

  return res.status(201).json({
    message: "Bid placed successfully!",
    bid: newBid
  });
});

// Buyer: Get my bids
app.get("/api/my-bids", authenticateJWT, (req: AuthRequest, res: Response) => {
  const buyer_id = req.user?.id;
  const db = readDB();

  // Find all bids placed by this buyer
  const buyerBids = db.bids.filter((b) => b.buyer_id === buyer_id);

  // Map and group bids by auction to provide clear bidding summaries
  const myBidsSummary = buyerBids.map((bid) => {
    const auction = db.auctions.find((a) => a.id === bid.auction_id);
    const product = auction ? db.products.find((p) => p.id === auction.product_id) : null;
    
    // Find highest bid for this auction to calculate status
    const allAuctionBids = db.bids.filter((b) => b.auction_id === bid.auction_id);
    const highestBid = allAuctionBids.reduce((prev, curr) => (curr.bid_amount > prev.bid_amount ? curr : prev));

    let bidStatus: "Winning" | "Won" | "Outbid" | "Lost" = "Outbid";
    if (auction?.status === "CLOSED") {
      const isWinner = db.winners.some((w) => w.auction_id === auction.id && w.buyer_id === buyer_id && w.winning_amount === bid.bid_amount);
      bidStatus = isWinner ? "Won" : "Lost";
    } else {
      // Auction is Active/Upcoming
      const isCurrentlyHighest = highestBid.buyer_id === buyer_id && highestBid.bid_amount === bid.bid_amount;
      bidStatus = isCurrentlyHighest ? "Winning" : "Outbid";
    }

    return {
      id: bid.id,
      bidAmount: bid.bid_amount,
      bidTime: bid.bid_time,
      status: bidStatus,
      auctionName: product?.product_name || "Unknown Auction",
      productName: product?.product_name || "Unknown Product",
      category: product?.category || "N/A",
      auctionStatus: auction?.status || "CLOSED"
    };
  });

  // Sort by bid time descending
  myBidsSummary.sort((a, b) => new Date(b.bidTime).getTime() - new Date(a.bidTime).getTime());

  return res.json(myBidsSummary);
});

// Buyer: Get won auctions
app.get("/api/won-auctions", authenticateJWT, (req: AuthRequest, res: Response) => {
  const buyer_id = req.user?.id;
  const db = readDB();

  const myWins = db.winners
    .filter((w) => w.buyer_id === buyer_id)
    .map((win) => {
      const auction = db.auctions.find((a) => a.id === win.auction_id);
      const product = auction ? db.products.find((p) => p.id === auction.product_id) : null;

      return {
        id: win.id,
        auctionId: win.auction_id,
        winningAmount: win.winning_amount,
        wonAt: win.won_at,
        productName: product?.product_name || "Premium Asset",
        productDescription: product?.description || "",
        productImage: product?.image || "",
        category: product?.category || "Luxury"
      };
    });

  return res.json(myWins);
});


// ==========================================
// ADMIN API ROUTES
// ==========================================

// Get Dashboard Stats
app.get("/api/admin/dashboard", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const db = readDB();

  const totalBuyers = db.users.filter((u) => u.role === "Buyer").length;
  const activeAuctions = db.auctions.filter((a) => a.status === "ACTIVE").length;
  const completedAuctions = db.auctions.filter((a) => a.status === "CLOSED").length;
  const totalProducts = db.products.length;

  // Revenue is the sum of won bid amounts
  const totalRevenue = db.winners.reduce((acc, curr) => acc + curr.winning_amount, 0);

  const stats: DashboardStats = {
    totalBuyers,
    activeAuctions,
    completedAuctions,
    totalRevenue,
    totalProducts
  };

  return res.json(stats);
});

// Get Buyers list
app.get("/api/admin/buyers", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const db = readDB();
  const buyersOnly = db.users
    .filter((u) => u.role === "Buyer")
    .map(({ password, ...user }) => user); // Keep safe, omit passwords
  return res.json(buyersOnly);
});

// Update Buyer status (Suspend/Activate)
app.put("/api/admin/buyers/:id/status", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const { status } = req.body;
  if (status !== "Active" && status !== "Suspended") {
    return res.status(400).json({ error: "Invalid status. Must be 'Active' or 'Suspended'." });
  }

  const db = readDB();
  const idx = db.users.findIndex((u) => u.id === req.params.id && u.role === "Buyer");
  if (idx === -1) {
    return res.status(404).json({ error: "Buyer not found." });
  }

  db.users[idx].status = status;
  writeDB(db);

  return res.json({ message: `Buyer account has been ${status === 'Active' ? 'activated' : 'suspended'} successfully.` });
});

// Delete Buyer
app.delete("/api/admin/buyers/:id", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const db = readDB();
  const index = db.users.findIndex((u) => u.id === req.params.id && u.role === "Buyer");
  if (index === -1) {
    return res.status(404).json({ error: "Buyer not found." });
  }

  // Filter out the buyer
  db.users = db.users.filter((u) => u.id !== req.params.id);
  
  // Also clean up their bids and winnings if appropriate
  db.bids = db.bids.filter((b) => b.buyer_id !== req.params.id);
  db.winners = db.winners.filter((w) => w.buyer_id !== req.params.id);

  writeDB(db);

  return res.json({ message: "Buyer account deleted successfully." });
});

// Admin Product Management: Create
app.post("/api/admin/products", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const { product_name, description, image, category, base_price } = req.body;

  if (!product_name || !description || !category || base_price === undefined || isNaN(Number(base_price))) {
    return res.status(400).json({ error: "Missing required product details." });
  }

  const db = readDB();
  const newProduct: Product = {
    id: `p-${Date.now()}`,
    product_name,
    description,
    image: image || "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&q=80&w=400",
    category,
    base_price: Number(base_price)
  };

  db.products.push(newProduct);
  writeDB(db);

  return res.status(201).json({ message: "Product created successfully.", product: newProduct });
});

// Admin Product Management: Read all
app.get("/api/admin/products", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const db = readDB();
  return res.json(db.products);
});

// Admin Product Management: Update
app.put("/api/admin/products/:id", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const { product_name, description, image, category, base_price } = req.body;

  const db = readDB();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: "Product not found." });
  }

  if (product_name) db.products[idx].product_name = product_name;
  if (description) db.products[idx].description = description;
  if (image) db.products[idx].image = image;
  if (category) db.products[idx].category = category;
  if (base_price !== undefined && !isNaN(Number(base_price))) {
    db.products[idx].base_price = Number(base_price);
  }

  writeDB(db);
  return res.json({ message: "Product updated successfully.", product: db.products[idx] });
});

// Admin Product Management: Delete
app.delete("/api/admin/products/:id", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const db = readDB();
  const index = db.products.findIndex((p) => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: "Product not found." });
  }

  // Verify that there is no active auction referencing this product
  const activeAuction = db.auctions.find(a => a.product_id === req.params.id && (a.status === "ACTIVE" || a.status === "UPCOMING"));
  if (activeAuction) {
    return res.status(400).json({ error: "Cannot delete product. It is currently linked to an active or upcoming auction." });
  }

  db.products = db.products.filter(p => p.id !== req.params.id);
  writeDB(db);

  return res.json({ message: "Product deleted successfully." });
});

// Admin Auction Management: Create
app.post("/api/admin/auctions", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const { product_id, start_time, end_time, minimum_increment } = req.body;

  if (!product_id || !start_time || !end_time || !minimum_increment) {
    return res.status(400).json({ error: "All auction parameters are required." });
  }

  const db = readDB();

  // Validate product exists
  const product = db.products.find(p => p.id === product_id);
  if (!product) {
    return res.status(404).json({ error: "Selected product does not exist." });
  }

  // Ensure no other active or upcoming auction for this product
  const activeAuction = db.auctions.find(a => a.product_id === product_id && a.status !== "CLOSED");
  if (activeAuction) {
    return res.status(400).json({ error: "There is already an active or upcoming auction scheduled for this product." });
  }

  // Parse start/end dates
  const startD = new Date(start_time);
  const endD = new Date(end_time);
  const now = new Date();

  if (endD <= startD) {
    return res.status(400).json({ error: "Auction end time must be after the start time." });
  }

  let status: "UPCOMING" | "ACTIVE" = "UPCOMING";
  if (now >= startD && now < endD) {
    status = "ACTIVE";
  }

  const newAuction: Auction = {
    id: `a-${Date.now()}`,
    product_id,
    start_time: startD.toISOString(),
    end_time: endD.toISOString(),
    minimum_increment: Number(minimum_increment),
    status
  };

  db.auctions.push(newAuction);
  writeDB(db);

  broadcastUpdate({
    type: "AUCTION_CREATED",
    auction: { ...newAuction, product }
  });

  return res.status(201).json({ message: "Auction created successfully.", auction: newAuction });
});

// Admin Auction Management: Update (Status Control: Start, Pause, Resume, Close)
app.put("/api/admin/auctions/:id", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const { status, start_time, end_time, minimum_increment } = req.body;

  const db = readDB();
  const idx = db.auctions.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: "Auction not found." });
  }

  const auction = db.auctions[idx];

  if (status) {
    if (!["UPCOMING", "ACTIVE", "PAUSED", "CLOSED"].includes(status)) {
      return res.status(400).json({ error: "Invalid auction status transition." });
    }
    
    // Transitioning to CLOSED manually
    if (status === "CLOSED" && auction.status !== "CLOSED") {
      auction.status = "CLOSED";
      // Auto assign winner if there are bids
      const bids = db.bids.filter(b => b.auction_id === auction.id);
      if (bids.length > 0) {
        const highestBid = bids.reduce((prev, curr) => (curr.bid_amount > prev.bid_amount ? curr : prev));
        const newWinner: Winner = {
          id: `w-${Date.now()}`,
          auction_id: auction.id,
          buyer_id: highestBid.buyer_id,
          winning_amount: highestBid.bid_amount,
          won_at: new Date().toISOString()
        };
        db.winners.push(newWinner);
      }
    } else {
      auction.status = status;
    }
  }

  if (start_time) auction.start_time = new Date(start_time).toISOString();
  if (end_time) auction.end_time = new Date(end_time).toISOString();
  if (minimum_increment) auction.minimum_increment = Number(minimum_increment);

  writeDB(db);

  broadcastUpdate({
    type: "AUCTION_MODIFIED",
    auctionId: req.params.id,
    status: auction.status,
    auction
  });

  return res.json({ message: "Auction status updated successfully.", auction });
});

// Admin Auction Management: Delete
app.delete("/api/admin/auctions/:id", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const db = readDB();
  const idx = db.auctions.findIndex((a) => a.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: "Auction not found." });
  }

  // Allow deleting closed or upcoming, but active needs care
  db.auctions = db.auctions.filter(a => a.id !== req.params.id);
  // Clean up its bids
  db.bids = db.bids.filter(b => b.auction_id !== req.params.id);
  // Clean up winner if any
  db.winners = db.winners.filter(w => w.auction_id !== req.params.id);

  writeDB(db);
  return res.json({ message: "Auction deleted successfully." });
});

// Admin: Retrieve auction results summary
app.get("/api/admin/results", authenticateJWT, requireAdmin, (req: AuthRequest, res: Response) => {
  const db = readDB();
  
  const results = db.winners.map((win) => {
    const auction = db.auctions.find(a => a.id === win.auction_id);
    const product = db.products.find(p => p.id === auction?.product_id);
    const winnerUser = db.users.find(u => u.id === win.buyer_id);
    const totalBidsCount = db.bids.filter(b => b.auction_id === win.auction_id).length;

    let durationStr = "N/A";
    if (auction) {
      const durMs = new Date(auction.end_time).getTime() - new Date(auction.start_time).getTime();
      const durHours = Math.round((durMs / (1000 * 60 * 60)) * 10) / 10;
      durationStr = `${durHours} hours`;
    }

    return {
      id: win.id,
      auctionId: win.auction_id,
      productName: product?.product_name || "Premium Item",
      winnerName: winnerUser?.full_name || "Unknown Buyer",
      winnerEmail: winnerUser?.email || "N/A",
      winningBid: win.winning_amount,
      totalBids: totalBidsCount,
      duration: durationStr,
      wonAt: win.won_at
    };
  });

  return res.json(results);
});

// ==========================================
// GEMINI AI INTEGRATION ROUTE
// ==========================================
app.post("/api/ai/suggest-description", authenticateJWT, requireAdmin, async (req: AuthRequest, res: Response) => {
  const { productName, category } = req.body;
  if (!productName) {
    return res.status(400).json({ error: "Product Name is required to suggest description." });
  }

  try {
    const prompt = `Write a compelling, sophisticated, and premium product description for an online auction item.
Product Name: "${productName}"
Category: "${category || 'Luxury Goods'}"

Guidelines:
1. Make it sound exclusive, rare, and highly desirable for prospective bidders.
2. Structure it with 2-3 sentence overview of its legacy or artistic merit, followed by 3 brief bullet points of outstanding key features (e.g. materials, authenticity, condition).
3. Do not use generic placeholders or markdown headings, keep it ready to paste.
4. Total length should be under 150 words.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
    });

    const description = response.text || "Failed to generate description. Please try again.";
    return res.json({ description: description.trim() });
  } catch (error: any) {
    console.error("Gemini description suggestion failed:", error);
    return res.status(500).json({ error: "Gemini AI generation failed. Check your API key." });
  }
});


// ==========================================
// VITE DEV SERVER / PRODUCTION SERVING
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Vite middleware for development...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving static production assets from /dist...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server started. Listening on http://localhost:${PORT}`);
  });
}

startServer();
