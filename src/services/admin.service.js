"use strict";

const supabase = require("../config/supabase");
const { AppError } = require("../middleware/errorHandler");
const { formatMoney } = require("../utils/helpers");

// ─── Dashboard Stats ──────────────────────────────────────────────────────────

/**
 * Returns a full analytics snapshot for the admin dashboard.
 * All queries run in parallel via Promise.all for performance.
 */
const getDashboardStats = async () => {
  const [
    orderCounts,
    revenue,
    recentOrders,
    topStates,
    couponStats,
    todayStats,
  ] = await Promise.all([
    getOrderCounts(),
    getRevenue(),
    getRecentOrders(5),
    getTopStates(5),
    getCouponStats(),
    getTodayStats(),
  ]);

  return {
    orders:        orderCounts,
    revenue,
    today:         todayStats,
    recent_orders: recentOrders,
    top_states:    topStates,
    coupons:       couponStats,
    generated_at:  new Date().toISOString(),
  };
};

// ─── Order Counts by Status ───────────────────────────────────────────────────

const getOrderCounts = async () => {
  const { data, error } = await supabase
    .from("orders")
    .select("order_status");

  if (error) throw new AppError("Failed to fetch order counts.", 500);

  const counts = {
    total:     0,
    pending:   0,
    confirmed: 0,
    shipped:   0,
    delivered: 0,
    cancelled: 0,
  };

  (data || []).forEach(({ order_status }) => {
    counts.total++;
    if (counts[order_status] !== undefined) counts[order_status]++;
  });

  // Conversion rate = delivered / total (excluding cancelled)
  const activeOrders = counts.total - counts.cancelled;
  counts.conversion_rate = activeOrders > 0
    ? `${((counts.delivered / activeOrders) * 100).toFixed(1)}%`
    : "0%";

  return counts;
};

// ─── Revenue Metrics ──────────────────────────────────────────────────────────

const getRevenue = async () => {
  const { data, error } = await supabase
    .from("orders")
    .select("total_price, discount_amount, order_status, created_at");

  if (error) throw new AppError("Failed to fetch revenue data.", 500);

  const orders = data || [];

  const confirmedOrDelivered = orders.filter(
    (o) => o.order_status === "confirmed" || o.order_status === "delivered" || o.order_status === "shipped"
  );

  const totalRevenue    = confirmedOrDelivered.reduce((s, o) => s + Number(o.total_price), 0);
  const totalDiscounts  = confirmedOrDelivered.reduce((s, o) => s + Number(o.discount_amount), 0);
  const avgOrderValue   = confirmedOrDelivered.length
    ? totalRevenue / confirmedOrDelivered.length
    : 0;

  // Revenue this month
  const now       = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonth  = confirmedOrDelivered.filter((o) => new Date(o.created_at) >= monthStart);
  const monthRevenue = thisMonth.reduce((s, o) => s + Number(o.total_price), 0);

  return {
    total:           totalRevenue,
    total_formatted: `₦${formatMoney(totalRevenue)}`,
    this_month:      monthRevenue,
    this_month_formatted: `₦${formatMoney(monthRevenue)}`,
    avg_order_value: avgOrderValue,
    avg_order_formatted: `₦${formatMoney(avgOrderValue)}`,
    total_discounts: totalDiscounts,
    total_discounts_formatted: `₦${formatMoney(totalDiscounts)}`,
  };
};

// ─── Today's Stats ────────────────────────────────────────────────────────────

const getTodayStats = async () => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("orders")
    .select("total_price, order_status")
    .gte("created_at", todayStart.toISOString());

  if (error) throw new AppError("Failed to fetch today's stats.", 500);

  const orders = data || [];
  const revenue = orders
    .filter((o) => o.order_status !== "cancelled")
    .reduce((s, o) => s + Number(o.total_price), 0);

  return {
    orders:           orders.length,
    revenue:          revenue,
    revenue_formatted: `₦${formatMoney(revenue)}`,
  };
};

// ─── Recent Orders ────────────────────────────────────────────────────────────

const getRecentOrders = async (limit = 5) => {
  const { data, error } = await supabase
    .from("orders")
    .select("id, customer_name, phone_number, state, total_price, order_status, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new AppError("Failed to fetch recent orders.", 500);
  return data || [];
};

// ─── Top States by Order Volume ───────────────────────────────────────────────

const getTopStates = async (limit = 5) => {
  const { data, error } = await supabase
    .from("orders")
    .select("state");

  if (error) throw new AppError("Failed to fetch state data.", 500);

  const stateCounts = {};
  (data || []).forEach(({ state }) => {
    stateCounts[state] = (stateCounts[state] || 0) + 1;
  });

  return Object.entries(stateCounts)
    .map(([state, count]) => ({ state, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
};

// ─── Coupon Usage Stats ───────────────────────────────────────────────────────

const getCouponStats = async () => {
  const { data, error } = await supabase
    .from("coupons")
    .select("code, discount_type, discount_value, uses_count, max_uses, is_active")
    .order("uses_count", { ascending: false })
    .limit(10);

  if (error) return [];   // non-fatal if coupons table doesn't exist yet
  return data || [];
};

// ─── Revenue Chart (last N days) ─────────────────────────────────────────────

/**
 * Returns daily revenue aggregated for the last `days` days.
 * Use this to populate a line/bar chart on the admin dashboard.
 */
const getRevenueChart = async (days = 30) => {
  const since = new Date();
  since.setDate(since.getDate() - days);
  since.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("orders")
    .select("total_price, order_status, created_at")
    .gte("created_at", since.toISOString())
    .neq("order_status", "cancelled")
    .order("created_at", { ascending: true });

  if (error) throw new AppError("Failed to fetch chart data.", 500);

  // Aggregate by date string "YYYY-MM-DD"
  const byDay = {};
  (data || []).forEach((o) => {
    const day = o.created_at.slice(0, 10);
    if (!byDay[day]) byDay[day] = { date: day, orders: 0, revenue: 0 };
    byDay[day].orders++;
    byDay[day].revenue += Number(o.total_price);
  });

  // Fill in missing days with zeros so charts render a continuous line
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    result.push(byDay[key] || { date: key, orders: 0, revenue: 0 });
  }

  return result;
};

module.exports = { getDashboardStats, getRevenueChart };