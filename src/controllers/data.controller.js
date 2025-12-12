import axios from "axios";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const API_BASE = (process.env.DUMMY_API_BASE || "https://dummyjson.com").trim();
const CACHE_TTL_MS = Number(process.env.CACHE_TTL_MS || 5 * 60 * 1000);
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 8000);
const LOCAL_DATA_PATH = path.resolve(__dirname, "../../data.json");

const memoryCache = new Map();
let localFallbackData = null;

const buildCacheKey = (endpoint, params) => {
  const normalized = Object.keys(params || {})
    .sort()
    .map((key) => `${key}:${params[key]}`)
    .join("|");
  return `${endpoint}?${normalized}`;
};

const isCacheValid = (entry) =>
  entry && (Date.now() - entry.timestamp) < CACHE_TTL_MS && entry.data;

const loadLocalFallback = async () => {
  if (localFallbackData) return localFallbackData;
  try {
    const raw = await fs.readFile(LOCAL_DATA_PATH, "utf-8");
    localFallbackData = JSON.parse(raw);
  } catch (error) {
    console.warn("Local fallback data not available:", error.message);
    localFallbackData = null;
  }
  return localFallbackData;
};

const getFallbackData = async (endpoint) => {
  const fallback = await loadLocalFallback();
  if (!fallback || !fallback.carts) return null;

  if (endpoint === "/carts") {
    return {
      carts: fallback.carts,
      total: fallback.carts.length,
      skip: 0,
      limit: fallback.carts.length,
    };
  }

  if (endpoint.startsWith("/carts/")) {
    const id = Number(endpoint.split("/carts/")[1]);
    const cart = fallback.carts.find((item) => item.id === id);
    return cart || null;
  }

  return null;
};

const fetchFromApi = async (endpoint, params = {}) => {
  const cacheKey = buildCacheKey(endpoint, params);
  const cached = memoryCache.get(cacheKey);
  if (isCacheValid(cached)) return { data: cached.data, source: "cache" };

  try {
    const response = await axios.get(`${API_BASE}${endpoint}`, {
      params,
      timeout: REQUEST_TIMEOUT_MS,
    });

    if (!response || typeof response.data === "undefined") {
      throw new Error("Invalid response structure from upstream API");
    }

    const payload = response.data;
    memoryCache.set(cacheKey, { data: payload, timestamp: Date.now() });
    return { data: payload, source: "api" };
  } catch (error) {
    console.error("Upstream API request failed:", error.message);
    const fallback = await getFallbackData(endpoint);
    if (fallback) return { data: fallback, source: "local" };
    throw error;
  }
};

const applyFilters = (carts, filters) => {
  const { userId, minTotal, maxTotal, search } = filters;

  return carts
    .filter((cart) => {
      if (userId && String(cart.userId) !== String(userId)) return false;
      if (typeof minTotal === "number" && cart.total < minTotal) return false;
      if (typeof maxTotal === "number" && cart.total > maxTotal) return false;
      if (search) {
        const match = cart.products?.some((product) =>
          product.title.toLowerCase().includes(search.toLowerCase())
        );
        if (!match) return false;
      }
      return true;
    })
    .map((cart) => ({
      ...cart,
      products: cart.products || [],
    }));
};

const parseNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

export const getCarts = async (req, res) => {
  try {
    const limit = parseNumber(req.query.limit, 10);
    const page = parseNumber(req.query.page, 1);
    const skip = Math.max(0, (page - 1) * limit);
    const userId = req.query.userId?.trim();
    const minTotal = req.query.minTotal
      ? Number(req.query.minTotal)
      : undefined;
    const maxTotal = req.query.maxTotal
      ? Number(req.query.maxTotal)
      : undefined;
    const search = req.query.search?.trim();

    const { data: raw, source } = await fetchFromApi("/carts", {
      limit,
      skip,
      userId,
    });

    const carts = raw?.carts || [];
    const filtered = applyFilters(carts, {
      userId,
      minTotal,
      maxTotal,
      search,
    });

    return res.status(200).json({
      data: filtered,
      pagination: {
        limit,
        page,
        returned: filtered.length,
        upstreamTotal: raw?.total ?? filtered.length,
      },
      source,
    });
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({
      message: "Failed to fetch carts",
      detail: error.message,
    });
  }
};

export const getCartById = async (req, res) => {
  try {
    const cartId = Number(req.params.id);
    if (!Number.isInteger(cartId) || cartId <= 0) {
      return res
        .status(400)
        .json({ message: "Cart id must be a positive integer" });
    }

    const { data: cart, source } = await fetchFromApi(`/carts/${cartId}`);

    if (!cart || !cart.id) {
      return res.status(404).json({ message: "Cart not found" });
    }
    return res.status(200).json({ data: cart, source });
  } catch (error) {
    const status = error.response?.status || 500;
    return res.status(status).json({
      message: "Failed to fetch cart",
      detail: error.message,
    });
  }
};
