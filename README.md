# Property Decision App

A React + Tailwind app to help decide whether you should buy or rent a property. It compares owning vs renting over a chosen horizon, checks affordability (DTI + stress test), computes price‑to‑rent, breakeven horizon, and shows cumulative cost charts.

---

## Features
- Inputs for purchase price, loan, fees, rent, growth, appreciation, taxes, etc.
- Own vs Rent cumulative cost comparison chart.
- Decision tag: **BUY / WAIT / RENT**.
- Dark mode toggle.
- Share state via URL and print/save to PDF.

---

## Installation (Windows)

### 1. Prerequisites
- [Node.js LTS](https://nodejs.org/) (includes npm)
- [Git](https://git-scm.com/download/win)

### 2. Clone and Setup
```powershell
git clone https://github.com/your-username/property-decision-app.git
cd property-decision-app
npm install
```

### 3. Run Development Server
```powershell
npm start
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production
```powershell
npm run build
```

---

## Tailwind Setup
Add the following Tailwind scaffolding:

**`tailwind.config.js`**
```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {},
  },
  plugins: [],
}
```

**`src/index.css`**
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

html, body, #root {
  height: 100%;
}
```

---

## Usage
- Update numbers in the input panels.
- Check affordability metrics, decision tag, and charts.
- Share your scenario with the URL or export as PDF.

---

## Disclaimer
This is an **educational tool only**. It simplifies property cashflows and does not constitute financial advice. Consult a licensed advisor before making real estate decisions.

/* -------------------------------------------------
   FILE: src/index.css (Tailwind scaffold)
   ------------------------------------------------- */
/* Tailwind layers */
@tailwind base;
@tailwind components;
@tailwind utilities;

/* App globals */
:root {
  color-scheme: light dark;
}
html, body, #root {
  height: 100%;
}
body {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* Utility tweaks */
.container {
  margin-left: auto;
  margin-right: auto;
}

/* Print-friendly: keep background white */
@media print {
  body { background: #ffffff !important; }
}


/* -------------------------------------------------
   FILE: README.md (minimal)
   ------------------------------------------------- */
# Property Buy Decision – React (No shadcn)

A single-page calculator that compares **Own vs Rent**, with affordability (DTI + stress), price-to-rent, breakeven, and a cumulative cost chart.

## Features
- Plain React + Tailwind UI (no shadcn)
- Recharts line chart, Framer Motion transitions, Lucide icons
- URL state sharing and Print-to-PDF
- Dark mode toggle

## Prerequisites
- Node.js LTS (Windows): https://nodejs.org/
- Git for Windows: https://git-scm.com/download/win

## Quick Start (Windows PowerShell)
```powershell
# 1) Create a new React + TypeScript app
npx create-react-app property-decision-app --template typescript
cd property-decision-app

# 2) Install dependencies
npm install tailwindcss postcss autoprefixer
npm install framer-motion recharts lucide-react

# 3) Initialize Tailwind
npx tailwindcss init -p   # creates tailwind.config.js and postcss.config.js

# 4) Configure Tailwind content paths (tailwind.config.js)
# Replace the "content" array with:
# content: ["./src/**/*.{js,jsx,ts,tsx}"],

# 5) Add Tailwind directives to src/index.css (overwrite with the provided scaffold)
#   @tailwind base; @tailwind components; @tailwind utilities; plus the globals in this file

# 6) Replace src/App.tsx with the code in this project (from the canvas)

# 7) Start the app
npm start
```

## Build
```powershell
npm run build
```

## Deploy
- Push to GitHub Pages, Vercel, or Netlify. For CRA, you can add `gh-pages` if you prefer GitHub Pages.

## Notes
- Percent inputs accept decimals (e.g., `0.035` = 3.5%).
- The calculator uses simplified cashflows; it’s educational, not financial advice.

