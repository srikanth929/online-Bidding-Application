/**
 * Shared Type Definitions for the Auction System
 */

export type UserRole = 'Buyer' | 'Admin';
export type UserStatus = 'Active' | 'Suspended';
export type AuctionStatus = 'UPCOMING' | 'ACTIVE' | 'PAUSED' | 'CLOSED';
export type BidStatus = 'Winning' | 'Outbid' | 'Won' | 'Lost';

export interface User {
  id: string;
  email: string;
  full_name: string;
  mobile: string;
  address: string;
  role: UserRole;
  status: UserStatus;
  password?: string; // Excluded from client responses for safety
}

export interface Product {
  id: string;
  product_name: string;
  description: string;
  image: string;
  category: string;
  base_price: number;
}

export interface Auction {
  id: string;
  product_id: string;
  start_time: string; // ISO String
  end_time: string; // ISO String
  minimum_increment: number;
  status: AuctionStatus;
  product?: Product; // Populated at runtime/helper
}

export interface Bid {
  id: string;
  buyer_id: string;
  auction_id: string;
  bid_amount: number;
  bid_time: string; // ISO String
  buyer_name?: string; // Populated helper
  status?: BidStatus;  // Populated helper
}

export interface Winner {
  id: string;
  auction_id: string;
  buyer_id: string;
  winning_amount: number;
  won_at: string; // ISO String
  product_name?: string; // Helper for display
  buyer_name?: string; // Helper for display
}

export interface DashboardStats {
  totalBuyers: number;
  activeAuctions: number;
  completedAuctions: number;
  totalRevenue: number;
  totalProducts: number;
}

export interface AppDatabase {
  users: User[];
  products: Product[];
  auctions: Auction[];
  bids: Bid[];
  winners: Winner[];
}
