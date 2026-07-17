/**
 * Client-Side API Helper for the Auction Application
 */

const API_BASE = "/api";

// JWT Helper
export function getToken(): string | null {
  return localStorage.getItem("auction_token");
}

export function setToken(token: string) {
  localStorage.setItem("auction_token", token);
}

export function removeToken() {
  localStorage.removeItem("auction_token");
  localStorage.removeItem("auction_user");
}

export function getCurrentUser() {
  const userJson = localStorage.getItem("auction_user");
  if (!userJson) return null;
  try {
    return JSON.parse(userJson);
  } catch (e) {
    return null;
  }
}

export function setCurrentUser(user: any) {
  localStorage.setItem("auction_user", JSON.stringify(user));
}

// Fetch Wrapper
async function apiRequest(endpoint: string, method = "GET", body?: any) {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  const token = getToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    method,
    headers,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${endpoint}`, config);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "An error occurred on the server.");
  }

  return data;
}

// Auth API
export const authApi = {
  login: async (email: string, password: string) => {
    const data = await apiRequest("/auth/login", "POST", { email, password });
    setToken(data.token);
    setCurrentUser(data.user);
    return data;
  },
  register: async (payload: any) => {
    const data = await apiRequest("/auth/register", "POST", payload);
    setToken(data.token);
    setCurrentUser(data.user);
    return data;
  },
  getProfile: async () => {
    return apiRequest("/buyer/profile", "GET");
  },
  updateProfile: async (payload: any) => {
    const data = await apiRequest("/buyer/profile", "PUT", payload);
    setCurrentUser(data.user);
    return data;
  },
  changePassword: async (payload: any) => {
    return apiRequest("/buyer/change-password", "POST", payload);
  }
};

// Auctions & Bids API
export const auctionApi = {
  getAll: async () => {
    return apiRequest("/auctions");
  },
  getLive: async () => {
    return apiRequest("/auctions/live");
  },
  getDetails: async (id: string) => {
    return apiRequest(`/auctions/${id}`);
  },
  placeBid: async (auction_id: string, bid_amount: number) => {
    return apiRequest("/bids", "POST", { auction_id, bid_amount });
  },
  getMyBids: async () => {
    return apiRequest("/my-bids");
  },
  getWonAuctions: async () => {
    return apiRequest("/won-auctions");
  }
};

// Admin API
export const adminApi = {
  getDashboardStats: async () => {
    return apiRequest("/admin/dashboard");
  },
  getBuyers: async () => {
    return apiRequest("/admin/buyers");
  },
  updateBuyerStatus: async (id: string, status: "Active" | "Suspended") => {
    return apiRequest(`/admin/buyers/${id}/status`, "PUT", { status });
  },
  deleteBuyer: async (id: string) => {
    return apiRequest(`/admin/buyers/${id}`, "DELETE");
  },
  // Products CRUD
  getProducts: async () => {
    return apiRequest("/admin/products");
  },
  createProduct: async (product: any) => {
    return apiRequest("/admin/products", "POST", product);
  },
  updateProduct: async (id: string, product: any) => {
    return apiRequest(`/admin/products/${id}`, "PUT", product);
  },
  deleteProduct: async (id: string) => {
    return apiRequest(`/admin/products/${id}`, "DELETE");
  },
  // Auctions CRUD
  createAuction: async (auction: any) => {
    return apiRequest("/admin/auctions", "POST", auction);
  },
  updateAuction: async (id: string, auction: any) => {
    return apiRequest(`/admin/auctions/${id}`, "PUT", auction);
  },
  deleteAuction: async (id: string) => {
    return apiRequest(`/admin/auctions/${id}`, "DELETE");
  },
  getResults: async () => {
    return apiRequest("/admin/results");
  }
};

// AI Suggestion API
export const aiApi = {
  suggestDescription: async (productName: string, category: string) => {
    return apiRequest("/ai/suggest-description", "POST", { productName, category });
  }
};
