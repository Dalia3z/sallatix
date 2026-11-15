import { prisma } from "@/lib/db";
import { safeQuery } from "./safe-query";

export function getReportMetrics() {
  return safeQuery(async () => {
    const [revenue, orders, products, users, merchants, reviews] = await Promise.all([
      prisma.order.aggregate({
        where: { status: "DELIVERED" },
        _sum: { totalMinor: true },
      }),
      prisma.order.count(),
      prisma.product.count(),
      prisma.user.count(),
      prisma.merchant.count(),
      prisma.review.count({ where: { status: "PUBLISHED" } }),
    ]);
    return {
      revenueMinor: revenue._sum.totalMinor ?? 0,
      orders,
      products,
      users,
      merchants,
      reviews,
    };
  });
}

export function getRevenueByDay(days = 14) {
  return safeQuery(async () => {
    const since = new Date();
    since.setDate(since.getDate() - (days - 1));
    since.setHours(0, 0, 0, 0);

    const orders = await prisma.order.findMany({
      where: { createdAt: { gte: since } },
      select: { createdAt: true, totalMinor: true },
    });

    const buckets = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      buckets.set(d.toISOString().slice(0, 10), 0);
    }
    for (const o of orders) {
      const key = o.createdAt.toISOString().slice(0, 10);
      buckets.set(key, (buckets.get(key) ?? 0) + o.totalMinor);
    }

    return [...buckets.entries()].map(([date, value]) => ({
      label: date.slice(5), // "MM-DD"
      value,
    }));
  });
}

export function getOrdersByStatus() {
  return safeQuery(async () => {
    const grouped = await prisma.order.groupBy({
      by: ["status"],
      _count: { _all: true },
    });
    return grouped.map((g) => ({
      label: g.status.replace(/_/g, " "),
      value: g._count._all,
    }));
  });
}

export function getProductsByCategory() {
  return safeQuery(async () => {
    const grouped = await prisma.product.groupBy({
      by: ["categoryId"],
      _count: { _all: true },
    });
    const ids = grouped.map((g) => g.categoryId).filter(Boolean) as string[];
    const cats = await prisma.category.findMany({
      where: { id: { in: ids } },
      select: { id: true, name: true },
    });
    const nameMap = new Map(cats.map((c) => [c.id, c.name]));
    return grouped.map((g) => ({
      label: g.categoryId ? (nameMap.get(g.categoryId) ?? "—") : "Uncategorized",
      value: g._count._all,
    }));
  });
}

export function getUsersByRole() {
  return safeQuery(async () => {
    const grouped = await prisma.user.groupBy({
      by: ["role"],
      _count: { _all: true },
    });
    return grouped.map((g) => ({ label: g.role, value: g._count._all }));
  });
}

export function getTopProducts(limit = 6) {
  return safeQuery(async () => {
    const grouped = await prisma.orderItem.groupBy({
      by: ["productId"],
      _count: { _all: true },
      _sum: { quantity: true },
    });
    grouped.sort((a, b) => b._count._all - a._count._all);
    const top = grouped.slice(0, limit);
    const products = await prisma.product.findMany({
      where: { id: { in: top.map((t) => t.productId) } },
      select: { id: true, name: true },
    });
    const nameMap = new Map(products.map((p) => [p.id, p.name]));
    return top.map((t) => ({
      name: nameMap.get(t.productId) ?? "—",
      orders: t._count._all,
      units: t._sum.quantity ?? 0,
    }));
  });
}
