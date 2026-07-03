# Arogya Pharmacy Management System

Arogya is a complete, production-ready, and offline-first Desktop Pharmacy Management System designed to run locally on Windows. It is built to operate with high data density, professional contrast themes, and counter-privacy standards.

---

## 🚀 Key Features

*   **Prescription Point-of-Sale (POS) Billing:**
    *   Optimized search indexing for immediate drug generic/brand autocomplete matching.
    *   **FIFO (First-In, First-Out) Batch Allocation:** Automatically routes inventory sells through batches nearing expiry first, warning of split transactions.
    *   Isolated focus listener prevents barcode keystrokes from stealing field inputs during metadata logging.
*   **Inventory & Shelves Management:**
    *   Detailed stock lists with physical rack/shelf locations.
    *   **Dynamic low stock warnings**: Set custom thresholds per medicine (tablets vs liquid syrups require different warning frequencies) to trigger alert indicators reactively.
    *   Form-factor categories (Tablet, Capsule, Syrup, drops, Ointment, etc.).
*   **Privacy-First Analytics Dashboard:**
    *   Masks profit figures from counter screens to preserve privacy.
    *   Includes total transaction counters, real-time warning indicators, daily sales graphs, and custom timeframe filters.
*   **Custom Business Profile Settings:**
    *   Configure dynamic pharmacy headers (Name, Address, Contact details) and PAN/VAT registrations.
    *   Custom print receipt footers (e.g., return constraints or holiday schedules).
*   **Security & Database Archives:**
    *   Uses a highly structured SQLite database managed on the main process.
    *   Dynamic connection pool safeguards against HMR/reloading interruptions.
    *   Offers single-click database ZIP exports secured with AES-256 encryption.
*   **Silent Background Auto-Updates:**
    *   Exposes a "Check for Updates" tool inside settings bridged to public GitHub Releases.
    *   Downloads updates silently in the background and prompts users for a hot-restart, preserving local database tables cleanly.

---

## 🛠️ Technology Stack

*   **Runtime Framework:** Electron + React (Vite) + TypeScript
*   **Styling:** Tailwind CSS v4 + Vanilla CSS Custom Variable dark themes
*   **Database engine:** SQLite via `better-sqlite3` (running on the Main Process)
*   **State Management:** Zustand (Renderer process synchronization)
*   **Packager / Updater:** Electron Builder + `electron-updater` (GitHub Provider)

---

## 💻 Developer Commands

Clone the repository and run the following scripts inside your terminal:

```bash
# 1. Install dependencies
npm install

# 2. Start the hot-reload developer window
npm run dev

# 3. Typecheck Node and Web modules
npm run typecheck

# 4. Compile production bundles
npm run build

# 5. Pack a local Windows installer (.exe)
npm run build:win

# 6. Build and publish release directly to GitHub
# (requires GH_TOKEN environment variable set)
npm run release:win
```

For a detailed deployment setup, see the [RELEASE_TO_GITHUB.md](./RELEASE_TO_GITHUB.md) document.
