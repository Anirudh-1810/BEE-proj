import { DEFAULT_QUICK_PROMPTS, matchWebsiteGuide } from './knowledgeBase.js';

const DEFAULT_MARGIN_PERCENT = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

const clampMargin = (value) => {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) return DEFAULT_MARGIN_PERCENT;
  return Math.min(90, Math.max(5, Math.round(parsed)));
};

const roundMoney = (val) => Math.round((Number(val) || 0) * 100) / 100;

const formatUsd = (amount) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatShortDate = (dateValue) => {
  const date = new Date(dateValue);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

/**
 * Compute comprehensive owner analytics from live Product and StockLog collections.
 * Profit figures are estimated using the configurable gross margin percentage because
 * Product stores selling `price` without a separate wholesale `costPrice` field.
 */
export async function computeOwnerInsights({ Product, StockLog, marginPercent = DEFAULT_MARGIN_PERCENT }) {
  const margin = clampMargin(marginPercent);
  const marginRate = margin / 100;

  const [products, logs] = await Promise.all([
    Product.find({}).lean(),
    StockLog.find({})
      .populate('product', 'name sku category price quantity lowStockThreshold')
      .populate('user', 'name role')
      .sort({ timestamp: -1 })
      .lean(),
  ]);

  const productMap = new Map(products.map((p) => [String(p._id), p]));

  // Aggregate OUT (sales/dispatch) and IN (restock) metrics per product
  const salesByProduct = new Map();
  const restockByProduct = new Map();
  const dailyTrendMap = new Map();

  let totalUnitsSold = 0;
  let totalUnitsRestocked = 0;
  let totalSalesRevenue = 0;

  for (const log of logs) {
    const prodId = log.product?._id ? String(log.product._id) : String(log.product || '');
    const prod = productMap.get(prodId) || log.product;
    if (!prod) continue;

    const unitPrice = Number(prod.price) || 0;
    const qty = Number(log.quantityChanged) || 0;
    const dayKey = new Date(log.timestamp).toISOString().slice(0, 10);

    if (!dailyTrendMap.has(dayKey)) {
      dailyTrendMap.set(dayKey, {
        date: dayKey,
        label: formatShortDate(log.timestamp),
        unitsIn: 0,
        unitsOut: 0,
        revenue: 0,
        estimatedProfit: 0,
      });
    }
    const dayBucket = dailyTrendMap.get(dayKey);

    if (log.type === 'OUT') {
      const revenue = qty * unitPrice;
      totalUnitsSold += qty;
      totalSalesRevenue += revenue;

      dayBucket.unitsOut += qty;
      dayBucket.revenue = roundMoney(dayBucket.revenue + revenue);
      dayBucket.estimatedProfit = roundMoney(dayBucket.revenue * marginRate);

      const current = salesByProduct.get(prodId) || {
        productId: prodId,
        name: prod.name,
        sku: prod.sku,
        category: prod.category,
        price: unitPrice,
        currentStock: Number(prod.quantity) || 0,
        lowStockThreshold: Number(prod.lowStockThreshold) || 5,
        unitsSold: 0,
        revenue: 0,
        estimatedProfit: 0,
        orderEvents: 0,
      };
      current.unitsSold += qty;
      current.revenue = roundMoney(current.revenue + revenue);
      current.estimatedProfit = roundMoney(current.revenue * marginRate);
      current.orderEvents += 1;
      salesByProduct.set(prodId, current);
    } else if (log.type === 'IN') {
      totalUnitsRestocked += qty;
      dayBucket.unitsIn += qty;
      restockByProduct.set(prodId, (restockByProduct.get(prodId) || 0) + qty);
    }
  }

  // Inventory valuation & category breakdown
  const categoryMap = new Map();
  let totalStockUnits = 0;
  let totalInventoryValue = 0;
  const lowStockItems = [];
  const outOfStockItems = [];
  const slowMovingItems = [];

  for (const prod of products) {
    const id = String(prod._id);
    const qty = Number(prod.quantity) || 0;
    const price = Number(prod.price) || 0;
    const threshold = Number(prod.lowStockThreshold) || 5;
    const stockValue = roundMoney(qty * price);
    const sales = salesByProduct.get(id);

    totalStockUnits += qty;
    totalInventoryValue = roundMoney(totalInventoryValue + stockValue);

    const catEntry = categoryMap.get(prod.category) || {
      category: prod.category,
      productCount: 0,
      stockUnits: 0,
      inventoryValue: 0,
      unitsSold: 0,
      revenue: 0,
      estimatedProfit: 0,
    };
    catEntry.productCount += 1;
    catEntry.stockUnits += qty;
    catEntry.inventoryValue = roundMoney(catEntry.inventoryValue + stockValue);
    if (sales) {
      catEntry.unitsSold += sales.unitsSold;
      catEntry.revenue = roundMoney(catEntry.revenue + sales.revenue);
      catEntry.estimatedProfit = roundMoney(catEntry.revenue * marginRate);
    }
    categoryMap.set(prod.category, catEntry);

    if (qty === 0) {
      outOfStockItems.push({
        _id: id,
        name: prod.name,
        sku: prod.sku,
        category: prod.category,
        quantity: qty,
        lowStockThreshold: threshold,
        price,
        unitsSold: sales?.unitsSold || 0,
        suggestedReorderQty: Math.max(threshold * 2, (sales?.unitsSold || 0) + threshold),
      });
    } else if (qty <= threshold) {
      lowStockItems.push({
        _id: id,
        name: prod.name,
        sku: prod.sku,
        category: prod.category,
        quantity: qty,
        lowStockThreshold: threshold,
        price,
        unitsSold: sales?.unitsSold || 0,
        suggestedReorderQty: Math.max(threshold * 2 - qty, sales?.unitsSold || threshold),
      });
    }

    if (!sales && qty > 0) {
      slowMovingItems.push({
        _id: id,
        name: prod.name,
        sku: prod.sku,
        category: prod.category,
        quantity: qty,
        stockValue,
      });
    }
  }

  const topSellingByUnits = Array.from(salesByProduct.values()).sort(
    (a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue
  );
  const topSellingByRevenue = Array.from(salesByProduct.values()).sort(
    (a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold
  );
  const categoryBreakdown = Array.from(categoryMap.values()).sort(
    (a, b) => b.revenue - a.revenue || b.inventoryValue - a.inventoryValue
  );
  const movementTrend = Array.from(dailyTrendMap.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-14);

  const restockPriority = [...outOfStockItems, ...lowStockItems].sort(
    (a, b) => a.quantity - b.quantity || b.unitsSold - a.unitsSold
  );

  const totalEstimatedProfit = roundMoney(totalSalesRevenue * marginRate);
  const potentialInventoryProfit = roundMoney(totalInventoryValue * marginRate);

  // Build AI-style actionable owner suggestions
  const suggestions = [];

  if (outOfStockItems.length > 0) {
    const names = outOfStockItems.slice(0, 3).map((i) => `${i.name} (${i.sku})`).join(', ');
    suggestions.push({
      priority: 'high',
      title: `Immediate Restock Needed (${outOfStockItems.length} Out of Stock)`,
      detail: `${names} ${outOfStockItems.length > 3 ? 'and others have' : 'has'} 0 units left. Restocking prevents missed orders.`,
      actionLabel: 'Review Inventory',
      actionTo: '/products',
    });
  }

  if (lowStockItems.length > 0) {
    const fastLow = lowStockItems.filter((i) => i.unitsSold > 0);
    const target = fastLow[0] || lowStockItems[0];
    suggestions.push({
      priority: 'high',
      title: `${lowStockItems.length} Product${lowStockItems.length > 1 ? 's' : ''} Below Threshold`,
      detail: `${target.name} has ${target.quantity} left (threshold ${target.lowStockThreshold}, ${target.unitsSold} sold recently). Suggested reorder: +${target.suggestedReorderQty} units.`,
      actionLabel: 'Adjust Stock',
      actionTo: '/products',
    });
  }

  if (topSellingByUnits.length > 0) {
    const leader = topSellingByUnits[0];
    const revLeader = topSellingByRevenue[0];
    suggestions.push({
      priority: 'opportunity',
      title: `Top Mover: ${leader.name} (${leader.unitsSold} units sold)`,
      detail:
        revLeader && revLeader.productId !== leader.productId
          ? `${leader.name} leads in unit volume, while ${revLeader.name} generates the highest revenue (${formatUsd(revLeader.revenue)} / est. profit ${formatUsd(revLeader.estimatedProfit)}). Keep safety buffer stock on both.`
          : `${leader.name} leads both sales volume and revenue (${formatUsd(leader.revenue)}, est. profit ${formatUsd(leader.estimatedProfit)}). Consider bulk supplier pricing to boost margins.`,
      actionLabel: 'View Stock Activity',
      actionTo: '/logs',
    });
  }

  if (slowMovingItems.length > 0) {
    const topSlow = [...slowMovingItems].sort((a, b) => b.stockValue - a.stockValue)[0];
    const tiedCapital = roundMoney(slowMovingItems.reduce((sum, i) => sum + i.stockValue, 0));
    suggestions.push({
      priority: 'info',
      title: `${slowMovingItems.length} Slow-Moving SKU${slowMovingItems.length > 1 ? 's' : ''} (${formatUsd(tiedCapital)} Tied Up)`,
      detail: `${topSlow.name} has ${topSlow.quantity} units (${formatUsd(topSlow.stockValue)}) with no recorded OUT sales yet. Consider bundling or promotional pricing.`,
      actionLabel: 'Inspect Catalog',
      actionTo: '/products',
    });
  }

  if (categoryBreakdown.length > 0) {
    const topCat = categoryBreakdown[0];
    suggestions.push({
      priority: 'info',
      title: `Strongest Category: ${topCat.category}`,
      detail: `${topCat.category} contributes ${formatUsd(topCat.revenue)} in sales (${formatUsd(topCat.estimatedProfit)} est. profit at ${margin}% margin) across ${topCat.productCount} SKUs.`,
      actionLabel: 'Open Dashboard',
      actionTo: '/dashboard',
    });
  }

  // Recent 30-day activity snapshot
  const thirtyDaysAgo = Date.now() - 30 * DAY_MS;
  const recentOutCount = logs.filter(
    (l) => l.type === 'OUT' && new Date(l.timestamp).getTime() >= thirtyDaysAgo
  ).length;

  return {
    marginPercent: margin,
    summary: {
      totalProducts: products.length,
      totalStockUnits,
      totalInventoryValue: roundMoney(totalInventoryValue),
      totalUnitsSold,
      totalUnitsRestocked,
      totalSalesRevenue: roundMoney(totalSalesRevenue),
      totalEstimatedProfit,
      potentialInventoryProfit,
      lowStockCount: lowStockItems.length,
      outOfStockCount: outOfStockItems.length,
      recentOutTransactions: recentOutCount,
      mostSellingProduct: topSellingByUnits[0] || null,
      highestRevenueProduct: topSellingByRevenue[0] || null,
    },
    topSellingByUnits: topSellingByUnits.slice(0, 6),
    topSellingByRevenue: topSellingByRevenue.slice(0, 6),
    categoryBreakdown,
    movementTrend,
    restockPriority,
    slowMovingItems,
    suggestions,
    products,
  };
}

/**
 * Generate a conversational chatbot reply backed by live inventory & sales analytics.
 */
export async function processChatMessage({ message, user, Product, StockLog, marginPercent }) {
  const rawMessage = String(message || '').trim();
  const normalized = rawMessage.toLowerCase();
  const insights = await computeOwnerInsights({ Product, StockLog, marginPercent });
  const { summary, topSellingByUnits, topSellingByRevenue, categoryBreakdown, restockPriority, suggestions, products } =
    insights;

  if (!rawMessage) {
    return {
      reply: 'Ask me anything about using StockPulse, your best-selling items, profit charts, or restock suggestions.',
      suggestions: DEFAULT_QUICK_PROMPTS,
      chart: null,
      actions: [{ label: 'Open AI Insights', to: '/assistant' }],
    };
  }

  // 1. Greeting
  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(normalized)) {
    const firstName = user?.name?.split(' ')[0] || 'there';
    return {
      reply:
        `Hi ${firstName}! I'm the **StockPulse AI Assistant**.\n\n` +
        `Right now you're tracking **${summary.totalProducts} products** (${summary.totalStockUnits} units valued at **${formatUsd(summary.totalInventoryValue)}**). ` +
        `${summary.outOfStockCount + summary.lowStockCount > 0 ? `You have **${summary.outOfStockCount + summary.lowStockCount} low/out-of-stock alerts**.` : 'All stock levels look healthy.'}\n\n` +
        `Ask me about **most selling items**, **profit charts**, **restock plans**, or **how to use the website**!`,
      suggestions: DEFAULT_QUICK_PROMPTS,
      chart: null,
      actions: [{ label: 'Open Full AI Dashboard', to: '/assistant' }],
    };
  }

  // 2. Most selling / top products
  if (
    normalized.includes('most selling') ||
    normalized.includes('best selling') ||
    normalized.includes('top selling') ||
    normalized.includes('top product') ||
    normalized.includes('popular') ||
    normalized.includes('best seller')
  ) {
    if (topSellingByUnits.length === 0) {
      return {
        reply:
          'There are no outgoing (`OUT`) stock movements recorded yet, so I cannot rank best-selling items yet. Use Quick Adjust (`-`) on Inventory cards when items are sold or dispatched.',
        suggestions: ['Show profit & sales charts', 'Which items need restocking?', 'How do I adjust stock?'],
        chart: null,
        actions: [{ label: 'Open Inventory', to: '/products' }],
      };
    }

    const lines = topSellingByUnits
      .slice(0, 5)
      .map(
        (item, idx) =>
          `${idx + 1}. **${item.name}** (${item.sku}) — **${item.unitsSold} units** sold • ${formatUsd(item.revenue)} revenue • ${item.currentStock} left`
      );

    return {
      reply:
        `Here are your **most selling items** by units dispatched:\n\n${lines.join('\n')}\n\n` +
        (summary.highestRevenueProduct
          ? `**Highest Revenue Driver:** ${summary.highestRevenueProduct.name} (${formatUsd(summary.highestRevenueProduct.revenue)}).`
          : ''),
      chart: {
        type: 'bar',
        title: 'Top Selling Items (Units Sold)',
        items: topSellingByUnits.slice(0, 5).map((item) => ({
          label: item.name,
          value: item.unitsSold,
          subValue: formatUsd(item.revenue),
        })),
      },
      suggestions: ['Show profit & sales charts', 'Which items need restocking?', 'Give me AI owner suggestions'],
      actions: [{ label: 'Open Profit Charts', to: '/assistant' }],
    };
  }

  // 3. Profit / revenue / margins / charts
  if (
    normalized.includes('profit') ||
    normalized.includes('revenue') ||
    normalized.includes('sales') ||
    normalized.includes('earning') ||
    normalized.includes('margin') ||
    normalized.includes('chart') ||
    normalized.includes('valuation')
  ) {
    const catLines = categoryBreakdown
      .slice(0, 4)
      .map(
        (c) =>
          `• **${c.category}**: ${formatUsd(c.revenue)} sales | **${formatUsd(c.estimatedProfit)}** est. profit (${c.unitsSold} sold)`
      );

    return {
      reply:
        `**Sales & Profit Snapshot** *(estimated at ${insights.marginPercent}% gross margin)*:\n` +
        `• **Recorded Sales Revenue:** ${formatUsd(summary.totalSalesRevenue)} (${summary.totalUnitsSold} units OUT)\n` +
        `• **Estimated Gross Profit:** ${formatUsd(summary.totalEstimatedProfit)}\n` +
        `• **Current Inventory Value:** ${formatUsd(summary.totalInventoryValue)} (potential profit: ${formatUsd(summary.potentialInventoryProfit)})\n\n` +
        (catLines.length > 0 ? `**By Category:**\n${catLines.join('\n')}` : ''),
      chart: {
        type: 'profit',
        title: `Est. Profit by Category (${insights.marginPercent}% margin)`,
        items: categoryBreakdown.map((c) => ({
          label: c.category,
          value: c.estimatedProfit,
          revenue: c.revenue,
          subValue: `${formatUsd(c.estimatedProfit)} profit`,
        })),
      },
      suggestions: ['What is my most selling item?', 'Give me AI owner suggestions', 'Which items need restocking?'],
      actions: [{ label: 'View Full Profit Charts', to: '/assistant' }],
    };
  }

  // 4. Low stock / restock
  if (
    normalized.includes('low stock') ||
    normalized.includes('out of stock') ||
    normalized.includes('restock') ||
    normalized.includes('reorder') ||
    normalized.includes('alert') ||
    normalized.includes('shortage')
  ) {
    if (restockPriority.length === 0) {
      return {
        reply: 'Great news! All products are currently above their low-stock thresholds.',
        suggestions: ['What is my most selling item?', 'Show profit & sales charts', 'Give me AI owner suggestions'],
        chart: null,
        actions: [{ label: 'Open Inventory', to: '/products' }],
      };
    }

    const lines = restockPriority
      .slice(0, 5)
      .map(
        (item) =>
          `• **${item.name}** (${item.sku}): **${item.quantity}** left (min ${item.lowStockThreshold}) — suggest reordering **+${item.suggestedReorderQty}** units`
      );

    return {
      reply:
        `**Restock Priority (${restockPriority.length} item${restockPriority.length > 1 ? 's' : ''}):**\n\n` +
        `${lines.join('\n')}`,
      chart: null,
      suggestions: ['What is my most selling item?', 'Show profit & sales charts', 'Give me AI owner suggestions'],
      actions: [{ label: 'Go to Inventory Cards', to: '/products' }],
    };
  }

  // 5. AI Owner Suggestions / All-in-one owner briefing
  if (
    normalized.includes('suggestion') ||
    normalized.includes('recommend') ||
    normalized.includes('owner') ||
    normalized.includes('insight') ||
    normalized.includes('advice') ||
    normalized.includes('summary') ||
    normalized.includes('slow') ||
    normalized.includes('dead stock')
  ) {
    const bulletLines = suggestions.map((s, i) => `${i + 1}. **${s.title}** — ${s.detail}`);
    return {
      reply:
        `**AI Owner Insights & Recommendations:**\n\n` +
        `${bulletLines.join('\n\n')}`,
      chart:
        topSellingByRevenue.length > 0
          ? {
              type: 'profit',
              title: `Top Revenue & Est. Profit (${insights.marginPercent}% margin)`,
              items: topSellingByRevenue.slice(0, 5).map((p) => ({
                label: p.name,
                value: p.estimatedProfit,
                revenue: p.revenue,
                subValue: `${formatUsd(p.estimatedProfit)} profit`,
              })),
            }
          : null,
      suggestions: ['What is my most selling item?', 'Which items need restocking?', 'How do I use this website?'],
      actions: [{ label: 'Open AI Owner Dashboard', to: '/assistant' }],
    };
  }

  // 6. Specific product / SKU lookup
  const matchedProduct = products.find(
    (p) =>
      normalized.includes(p.sku.toLowerCase()) ||
      normalized.includes(p.name.toLowerCase()) ||
      p.name
        .toLowerCase()
        .split(/\s+/)
        .some((word) => word.length >= 4 && normalized.includes(word))
  );

  if (matchedProduct) {
    const sales = topSellingByUnits.find((s) => s.productId === String(matchedProduct._id));
    const status =
      matchedProduct.quantity === 0
        ? 'Out of Stock'
        : matchedProduct.quantity <= matchedProduct.lowStockThreshold
          ? 'Low Stock'
          : 'Healthy';

    return {
      reply:
        `**${matchedProduct.name}** (\`${matchedProduct.sku}\`)\n` +
        `• **Category:** ${matchedProduct.category}\n` +
        `• **Unit Price:** ${formatUsd(matchedProduct.price)}\n` +
        `• **In Stock:** ${matchedProduct.quantity} units (${status}, alert at ≤ ${matchedProduct.lowStockThreshold})\n` +
        `• **Recorded Sales:** ${sales ? `${sales.unitsSold} units (${formatUsd(sales.revenue)} revenue, ${formatUsd(sales.estimatedProfit)} est. profit)` : '0 units sold so far'}`,
      chart: null,
      suggestions: ['What is my most selling item?', 'Show profit & sales charts', 'Which items need restocking?'],
      actions: [{ label: 'Find in Inventory', to: '/products' }],
    };
  }

  // 7. Website help / how-to guide
  const guide = matchWebsiteGuide(normalized);
  if (guide) {
    return {
      reply: `**${guide.title}**\n\n${guide.answer}`,
      chart: null,
      suggestions: DEFAULT_QUICK_PROMPTS,
      actions: guide.action ? [guide.action] : [],
    };
  }

  // 8. Smart fallback combining live status + guidance
  return {
    reply:
      `Here is a quick snapshot of your store:\n` +
      `• **Products:** ${summary.totalProducts} SKUs (${summary.totalStockUnits} total units)\n` +
      `• **Inventory Value:** ${formatUsd(summary.totalInventoryValue)}\n` +
      `• **Sales & Est. Profit:** ${formatUsd(summary.totalSalesRevenue)} revenue / ${formatUsd(summary.totalEstimatedProfit)} profit\n` +
      `• **Alerts:** ${summary.outOfStockCount} out of stock, ${summary.lowStockCount} low stock\n\n` +
      `Try asking one of the quick questions below, or open the **AI Insights** page for full profit charts.`,
    chart: null,
    suggestions: DEFAULT_QUICK_PROMPTS,
    actions: [
      { label: 'Open AI Insights', to: '/assistant' },
      { label: 'Open Inventory', to: '/products' },
    ],
  };
}
