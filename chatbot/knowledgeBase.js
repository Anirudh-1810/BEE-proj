/**
 * StockPulse Website Help & Role Guidance Knowledge Base
 */
export const WEBSITE_GUIDES = [
  {
    id: 'getting_started',
    keywords: ['how to use', 'guide', 'help', 'website', 'navigate', 'start', 'overview', 'menu'],
    title: 'How to Use StockPulse',
    answer:
      'StockPulse has four main areas in the left sidebar:\n' +
      '• **Dashboard** (`/dashboard`): Live KPIs (Total Products, Stock Units, Inventory Valuation, Low Stock Alerts) plus recent activity.\n' +
      '• **Inventory** (`/products`): Product cards with search, category filter, and `+ / -` Quick Adjust stock buttons.\n' +
      '• **Stock Activity** (`/logs`): Full audit trail of every IN (restock) and OUT (sale/dispatch) movement.\n' +
      '• **AI Insights & Assistant** (`/assistant`): Owner profit charts, best-selling items, restock planner, and AI recommendations.',
    action: { label: 'Go to Dashboard', to: '/dashboard' },
  },
  {
    id: 'roles_permissions',
    keywords: ['role', 'admin', 'staff', 'permission', 'cannot add', 'edit', 'delete', 'access'],
    title: 'Admin vs. Staff Permissions',
    answer:
      '• **Admin** (`admin@stockpulse.io`): Full access — can Add, Edit, and Delete products, upload product images, Quick Adjust stock (`+/-`), and view all analytics.\n' +
      '• **Staff** (`staff@stockpulse.io`): Can view the Dashboard, search/filter Inventory cards, use Quick Adjust (`+ / -`) to record stock changes, and review Stock Activity logs. Add/Edit/Delete are restricted to Admin.',
    action: { label: 'Open Inventory', to: '/products' },
  },
  {
    id: 'quick_adjust',
    keywords: ['adjust', 'stock', 'increase', 'decrease', 'plus', 'minus', 'update quantity', 'restock'],
    title: 'How to Adjust Stock Levels',
    answer:
      'Open **Inventory** (`/products`), locate the product card, and use the **-** or **+** buttons in the card footer to decrease or increase stock by 1 unit. Every change automatically creates an `IN` or `OUT` entry in **Stock Activity** (`/logs`).',
    action: { label: 'Open Inventory', to: '/products' },
  },
  {
    id: 'add_edit_product',
    keywords: ['add product', 'create product', 'new product', 'upload image', 'sku', 'threshold'],
    title: 'Adding or Editing Products (Admin)',
    answer:
      'Signed in as an **Admin**, go to **Inventory** (`/products`) and click **Add Product** (top right) to enter Name, SKU, Category, Quantity, Unit Price, Low Stock Threshold, and an optional image. Click **Edit** on any product card to update its details.',
    action: { label: 'Manage Inventory', to: '/products' },
  },
  {
    id: 'stock_logs',
    keywords: ['log', 'logs', 'history', 'audit', 'activity', 'movement', 'in', 'out'],
    title: 'Tracking Stock Activity Logs',
    answer:
      'Open **Stock Activity** (`/logs`) to inspect every `IN` (restock) and `OUT` (sale/dispatch) movement with timestamps, user attribution, quantities, and notes. You can filter by **All**, **IN**, or **OUT**.',
    action: { label: 'View Stock Activity', to: '/logs' },
  },
];

export const DEFAULT_QUICK_PROMPTS = [
  'What is my most selling item?',
  'Show profit & sales charts',
  'Which items need restocking?',
  'Give me AI owner suggestions',
  'How do I use this website?',
];

export function matchWebsiteGuide(normalizedMessage) {
  let bestGuide = null;
  let bestScore = 0;

  for (const guide of WEBSITE_GUIDES) {
    let score = 0;
    for (const kw of guide.keywords) {
      if (normalizedMessage.includes(kw)) {
        score += kw.includes(' ') ? 3 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestGuide = guide;
    }
  }

  return bestScore > 0 ? bestGuide : null;
}
