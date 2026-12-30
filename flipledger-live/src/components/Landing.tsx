"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  SAMPLE_FLIPS,
  SAMPLE_UNSOLD,
  MARKETPLACES,
  WAITLIST_MARKETPLACES,
  MILEAGE_RATE,
  MILEAGE_RATE_LABEL,
  computeFlip,
  flipsToCsv,
  formatMoney,
  formatPct,
  marketplaceById,
  summarize,
  type Flip,
  type MarketplaceId,
  type WaitlistMarketplaceId,
} from "@/lib/profit";

function newId() {
  return `flip-${Math.random().toString(36).slice(2, 10)}`;
}

function downloadBlob(filename: string, contents: string, type: string) {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function Landing() {
  const [flips, setFlips] = useState<Flip[]>(SAMPLE_FLIPS);
  const [email, setEmail] = useState("");
  const [markets, setMarkets] = useState<WaitlistMarketplaceId[]>([]);
  const [founding, setFounding] = useState(false);
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");

  // Remember where this visit came from (?ref= or ?utm_source=) for the signup.
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tag = params.get("ref") ?? params.get("utm_source");
      if (tag && tag.trim() !== "") sessionStorage.setItem("flipcogs-source", tag.trim().slice(0, 40));
    } catch {
      // Storage can be unavailable; the signup then counts as direct.
    }
  }, []);

  const rows = useMemo(() => flips.map(computeFlip), [flips]);
  const summary = useMemo(() => summarize(flips), [flips]);
  const unsoldValue = SAMPLE_UNSOLD.reduce((sum, item) => sum + item.cogs, 0);

  function updateFlip(id: string, patch: Partial<Flip>) {
    setFlips((current) => current.map((flip) => (flip.id === id ? { ...flip, ...patch } : flip)));
  }

  function addFlip() {
    setFlips((current) => [
      ...current,
      {
        id: newId(),
        name: "New flip",
        marketplace: "ebay",
        cogs: 0,
        salePrice: 0,
        shipping: 0,
        miles: 0,
      },
    ]);
  }

  function removeFlip(id: string) {
    setFlips((current) => (current.length > 1 ? current.filter((flip) => flip.id !== id) : current));
  }

  function exportCsv() {
    downloadBlob("FlipCogs-live-profit.csv", flipsToCsv(flips), "text/csv;charset=utf-8");
  }

  function toggleMarket(id: WaitlistMarketplaceId) {
    setMarkets((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("saving");
    setMessage("");
    let source = "";
    try {
      const params = new URLSearchParams(window.location.search);
      source =
        params.get("ref") ?? params.get("utm_source") ?? sessionStorage.getItem("flipcogs-source") ?? "";
    } catch {
      source = "";
    }
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          marketplaces: markets,
          foundingMember: founding,
          source,
          website,
        }),
      });
      const data = (await response.json()) as { error?: string; downloadUrl?: string };
      if (!response.ok || !data.downloadUrl) {
        setStatus("error");
        setMessage(data.error ?? "Could not save this signup.");
        return;
      }
      setDownloadUrl(data.downloadUrl);
      setStatus("done");
      setMessage("You're on the list. Your free FlipCogs template is ready.");
      const file = await fetch(data.downloadUrl);
      if (file.ok) {
        const csv = await file.text();
        downloadBlob("FlipCogs-Reseller-Profit-Tracker.csv", csv, "text/csv;charset=utf-8");
      }
    } catch {
      setStatus("error");
      setMessage("Could not save this signup. Try again.");
    }
  }

  return (
    <div className="page">
      <header className="nav">
        <a className="brand" href="#top">
          <span className="brand-mark" aria-hidden="true" />
          FlipCogs
        </a>
        <nav className="nav-links" aria-label="Primary">
          <a href="#calculator">Calculator</a>
          <a href="#features">Features</a>
          <a href="#pricing">Offer</a>
          <a className="nav-cta" href="#waitlist">
            Join waitlist
          </a>
        </nav>
      </header>

      <main id="top">
        <section className="hero">
          <p className="eyebrow">For cross-marketplace resellers</p>
          <h1>Know your real net profit on every flip — without fighting a spreadsheet.</h1>
          <p className="lede">
            eBay, Facebook Marketplace, Mercari, Poshmark, Kijiji, and local cash all take a
            different cut. FlipCogs tracks COGS, fees, shipping, and miles so the number you
            keep is the number you see.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#waitlist">
              Get the free template
            </a>
            <a className="btn btn-ghost" href="#calculator">
              Try the live calculator
            </a>
          </div>
          <ul className="hero-pills">
            <li>Fee math by marketplace</li>
            <li>Mileage deduction built in</li>
            <li>Tax-ready CSV export</li>
          </ul>
        </section>

        <section className="section" id="calculator">
          <div className="section-head">
            <p className="eyebrow">Live profit & COGS demo</p>
            <h2>Four sample flips, already on the books.</h2>
            <p>
              Edit any cell, add a flip, or switch marketplaces. Fees and mileage recalculate
              instantly. {MILEAGE_RATE_LABEL}.
            </p>
          </div>

          <div className="summary-grid">
            <article className="stat">
              <span>Total revenue</span>
              <strong>{formatMoney(summary.revenue)}</strong>
            </article>
            <article className="stat">
              <span>COGS + fees + shipping + mileage</span>
              <strong>{formatMoney(summary.costs)}</strong>
            </article>
            <article className="stat stat-profit">
              <span>True net profit</span>
              <strong>{formatMoney(summary.netProfit)}</strong>
            </article>
            <article className="stat">
              <span>Average ROI</span>
              <strong>{formatPct(summary.averageRoi)}</strong>
            </article>
          </div>

          <div className="toolbar">
            <button className="btn btn-primary" type="button" onClick={addFlip}>
              Add a flip
            </button>
            <button className="btn btn-ghost" type="button" onClick={exportCsv}>
              Export table as CSV
            </button>
          </div>

          <div className="table-wrap desktop-table">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Marketplace</th>
                  <th>COGS</th>
                  <th>Sale price</th>
                  <th>Shipping</th>
                  <th>Miles</th>
                  <th>Fees</th>
                  <th>Mileage</th>
                  <th>Net profit</th>
                  <th>ROI</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <input
                        aria-label="Item name"
                        value={row.name}
                        onChange={(e) => updateFlip(row.id, { name: e.target.value })}
                      />
                    </td>
                    <td>
                      <select
                        aria-label="Marketplace"
                        value={row.marketplace}
                        onChange={(e) =>
                          updateFlip(row.id, { marketplace: e.target.value as MarketplaceId })
                        }
                      >
                        {MARKETPLACES.map((market) => (
                          <option key={market.id} value={market.id} title={market.label}>
                            {market.shortLabel} ({Math.round(market.feeRate * 10000) / 100}%)
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        aria-label="Purchase cost"
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.cogs}
                        onChange={(e) => updateFlip(row.id, { cogs: Number(e.target.value) })}
                      />
                    </td>
                    <td>
                      <input
                        aria-label="Sale price"
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.salePrice}
                        onChange={(e) => updateFlip(row.id, { salePrice: Number(e.target.value) })}
                      />
                    </td>
                    <td>
                      <input
                        aria-label="Shipping cost"
                        type="number"
                        min="0"
                        step="0.01"
                        value={row.shipping}
                        onChange={(e) => updateFlip(row.id, { shipping: Number(e.target.value) })}
                      />
                    </td>
                    <td>
                      <input
                        aria-label="Miles driven"
                        type="number"
                        min="0"
                        step="0.1"
                        value={row.miles}
                        onChange={(e) => updateFlip(row.id, { miles: Number(e.target.value) })}
                      />
                    </td>
                    <td className="num">{formatMoney(row.fees)}</td>
                    <td className="num">{formatMoney(row.mileage)}</td>
                    <td className={`num ${row.netProfit >= 0 ? "pos" : "neg"}`}>
                      {formatMoney(row.netProfit)}
                    </td>
                    <td className="num">{formatPct(row.roi)}</td>
                    <td>
                      <button
                        className="icon-btn"
                        type="button"
                        onClick={() => removeFlip(row.id)}
                        aria-label={`Remove ${row.name}`}
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards">
            {rows.map((row) => (
              <article className="flip-card" key={row.id}>
                <div className="flip-card-top">
                  <input
                    aria-label="Item name"
                    value={row.name}
                    onChange={(e) => updateFlip(row.id, { name: e.target.value })}
                  />
                  <button
                    className="icon-btn"
                    type="button"
                    onClick={() => removeFlip(row.id)}
                    aria-label={`Remove ${row.name}`}
                  >
                    ×
                  </button>
                </div>
                <label>
                  Marketplace
                  <select
                    value={row.marketplace}
                    onChange={(e) =>
                      updateFlip(row.id, { marketplace: e.target.value as MarketplaceId })
                    }
                  >
                    {MARKETPLACES.map((market) => (
                      <option key={market.id} value={market.id}>
                        {market.label} ({Math.round(market.feeRate * 10000) / 100}%)
                      </option>
                    ))}
                  </select>
                </label>
                <div className="flip-grid">
                  <label>
                    COGS
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.cogs}
                      onChange={(e) => updateFlip(row.id, { cogs: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Sale price
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.salePrice}
                      onChange={(e) => updateFlip(row.id, { salePrice: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Shipping
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={row.shipping}
                      onChange={(e) => updateFlip(row.id, { shipping: Number(e.target.value) })}
                    />
                  </label>
                  <label>
                    Miles
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      value={row.miles}
                      onChange={(e) => updateFlip(row.id, { miles: Number(e.target.value) })}
                    />
                  </label>
                </div>
                <dl className="flip-math">
                  <div>
                    <dt>Fees</dt>
                    <dd>{formatMoney(row.fees)}</dd>
                  </div>
                  <div>
                    <dt>Mileage</dt>
                    <dd>{formatMoney(row.mileage)}</dd>
                  </div>
                  <div>
                    <dt>Net</dt>
                    <dd className={row.netProfit >= 0 ? "pos" : "neg"}>{formatMoney(row.netProfit)}</dd>
                  </div>
                  <div>
                    <dt>ROI</dt>
                    <dd>{formatPct(row.roi)}</dd>
                  </div>
                </dl>
                <p className="fine">
                  {marketplaceById(row.marketplace).label} fee rate{" "}
                  {(row.feeRate * 100).toFixed(2)}% · {row.miles} mi × ${MILEAGE_RATE.toFixed(2)}
                </p>
              </article>
            ))}
          </div>

          <aside className="inventory">
            <div>
              <p className="eyebrow">Unsold inventory</p>
              <h3>{formatMoney(unsoldValue)} still sitting in stock</h3>
              <p>
                Sample capital tied up across three unsold items. The full tracker keeps purchase
                cost on the books until each piece sells.
              </p>
            </div>
            <ul>
              {SAMPLE_UNSOLD.map((item) => (
                <li key={item.name}>
                  <span>{item.name}</span>
                  <em>
                    {item.marketplace} · {formatMoney(item.cogs)}
                  </em>
                </li>
              ))}
            </ul>
          </aside>
        </section>

        <section className="section" id="features">
          <div className="section-head">
            <p className="eyebrow">Why resellers stall</p>
            <h2>Gross sales look fine. Net profit is where flips go to die.</h2>
          </div>
          <div className="feature-grid">
            <article>
              <h3>Multi-marketplace COGS tracking</h3>
              <p>
                One ledger for eBay, Facebook Marketplace, Mercari, Poshmark, Kijiji, and local
                cash. Purchase cost stays attached to the item, not buried in a notes app.
              </p>
            </article>
            <article>
              <h3>Automatic fee and mileage math</h3>
              <p>
                Marketplace cuts and the IRS mileage rate apply as soon as you enter a sale or a
                pickup drive. No more guessing what you actually kept.
              </p>
            </article>
            <article>
              <h3>Unsold inventory value</h3>
              <p>
                See cash still trapped in stock. Unsold items keep their COGS visible so a busy
                sourcing week does not look like a profitable one.
              </p>
            </article>
            <article>
              <h3>One-click tax-ready CSV export</h3>
              <p>
                Download a clean spreadsheet with fees, shipping, mileage, net profit, and ROI
                already calculated. Hand it to yourself, a bookkeeper, or next season's you.
              </p>
            </article>
          </div>
        </section>

        <section className="section" id="pricing">
          <div className="section-head">
            <p className="eyebrow">Validation offer</p>
            <h2>Start free. Tell us if $29 is worth skipping the spreadsheet.</h2>
          </div>
          <div className="price-grid">
            <article className="price-card">
              <p className="eyebrow">Free forever starter</p>
              <h3>Reseller Profit Tracker CSV</h3>
              <p className="price">$0</p>
              <p>
                A ready-to-use spreadsheet with fee rates, mileage columns, example flips, and
                unsold inventory rows. Unlocked immediately when you enter your email.
              </p>
              <a className="btn btn-ghost" href="#waitlist">
                Unlock the template
              </a>
            </article>
            <article className="price-card featured">
              <p className="eyebrow">Founding member</p>
              <h3>Early access pass</h3>
              <p className="price">
                $29 <span>one-time</span>
              </p>
              <p>
                Waitlist only. No payment is collected yet. Check the box if you would pay $29
                when the full automated FlipCogs app launches.
              </p>
              <a className="btn btn-primary" href="#waitlist">
                Reserve founding interest
              </a>
            </article>
          </div>
        </section>

        <section className="section waitlist" id="waitlist">
          <div className="section-head">
            <p className="eyebrow">Waitlist + free template</p>
            <h2>Join the list. Download the tracker now.</h2>
            <p>
              Email is required. Marketplace checkboxes are optional. FlipCogs is an anonymous
              product preview.
            </p>
          </div>

          {status === "done" ? (
            <div className="success-card">
              <h3>Template unlocked</h3>
              <p>{message}</p>
              {downloadUrl ? (
                <a className="btn btn-primary" href={downloadUrl}>
                  Download the CSV again
                </a>
              ) : null}
            </div>
          ) : (
            <form className="waitlist-form" onSubmit={onSubmit}>
              <label className="hp" aria-hidden="true">
                Company website
                <input
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </label>
              <label>
                Email
                <input
                  type="email"
                  required
                  maxLength={254}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <fieldset>
                <legend>Marketplaces you use</legend>
                <div className="checks">
                  {WAITLIST_MARKETPLACES.map((market) => (
                    <label key={market.id} className="check">
                      <input
                        type="checkbox"
                        checked={markets.includes(market.id)}
                        onChange={() => toggleMarket(market.id)}
                      />
                      {market.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="check founding">
                <input
                  type="checkbox"
                  checked={founding}
                  onChange={(e) => setFounding(e.target.checked)}
                />
                I want the $29 one-time Founding Member pass when the full app launches. No
                payment is collected today.
              </label>
              <button className="btn btn-primary" type="submit" disabled={status === "saving"}>
                {status === "saving" ? "Saving…" : "Join waitlist & download template"}
              </button>
              {status === "error" ? <p className="form-error">{message}</p> : null}
              <p className="fine">
                We store your email, optional marketplace choices, and founding-member interest
                so we can send the template and measure demand. Emails are never shown publicly.
              </p>
            </form>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>FlipCogs · Anonymous product preview for reseller profit tracking.</p>
        <p>Fee rates and the IRS mileage figure are estimates for planning, not tax advice.</p>
      </footer>
    </div>
  );
}
