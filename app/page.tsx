 "use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PRODUCTS, type Dress } from "@/lib/products";

type CartItem = {
  dress: Dress;
  size: string;
  qty: number;
};

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

const CATEGORIES = [
  "All",
  ...Array.from(new Set(PRODUCTS.map((p) => p.category))),
];

export default function HomePage() {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"default" | "low" | "high">("default");
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = PRODUCTS.filter((p) => {
      const matchCat = category === "All" || p.category === category;
      const matchSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query);
      return matchCat && matchSearch;
    });

    if (sortBy === "low") {
      return [...filtered].sort((a, b) => a.priceInr - b.priceInr);
    }
    if (sortBy === "high") {
      return [...filtered].sort((a, b) => b.priceInr - a.priceInr);
    }
    return filtered;
  }, [category, search, sortBy]);

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const totalInr = cart.reduce(
    (sum, item) => sum + item.dress.priceInr * item.qty,
    0
  );

  function addToCart(dress: Dress) {
    const size = selectedSizes[dress.id] ?? dress.sizes[0];
    setCart((prev) => {
      const idx = prev.findIndex(
        (item) => item.dress.id === dress.id && item.size === size
      );
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], qty: updated[idx].qty + 1 };
        return updated;
      }
      return [...prev, { dress, size, qty: 1 }];
    });
    setStatus("");
    setCartOpen(true);
  }

  function updateQty(id: string, size: string, delta: number) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.dress.id === id && item.size === size
            ? { ...item, qty: item.qty + delta }
            : item
        )
        .filter((item) => item.qty > 0)
    );
  }

  async function handleCheckout() {
    if (cart.length === 0) return;
    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      setStatus("Please fill in your name, phone number, and delivery address.");
      return;
    }

    setLoading(true);
    setStatus("");

    try {
      const res = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({ id: item.dress.id, qty: item.qty })),
        }),
      });
      const order = await res.json();

      if (!res.ok || !order.orderId) {
        setStatus("Could not create order. Please check Razorpay API keys.");
        return;
      }

      const rzp = new window.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: "Tanvir Dresses",
        description: "Online Dress Order",
        order_id: order.orderId,
        prefill: {
          name: customerName.trim(),
          contact: phone.trim(),
        },
        notes: {
          address: address.trim(),
        },
        handler: async (response: Record<string, string>) => {
          const verifyRes = await fetch("/api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          });
          const verified = await verifyRes.json();
          if (verified.verified) {
            setCart([]);
            setStatus(`Order confirmed! Payment ID: ${verified.paymentId}`);
          } else {
            setStatus("Payment verification failed.");
          }
        },
        theme: { color: "#115e59" },
      });

      rzp.open();
    } catch {
      setStatus("Something went wrong while starting payment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <div className="bg-teal-950 px-4 py-2 text-center text-xs font-medium tracking-wide text-amber-200">
        Free shipping on orders above ₹1,499 • PhonePe, GPay &amp; all UPI accepted
      </div>

      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-900 text-sm font-bold text-amber-300">
              TD
            </span>
            <div>
              <h1 className="text-lg font-bold tracking-wider text-teal-950">
                TANVIR DRESSES
              </h1>
              <p className="text-[11px] text-stone-500">
                Ethnic • Sarees • Festive Wear
              </p>
            </div>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search kurti, saree, ethnic..."
            className="w-full rounded-full border border-stone-300 bg-stone-50 px-4 py-2 text-sm outline-none focus:border-teal-800 sm:w-72"
          />

          <button
            onClick={() => setCartOpen(true)}
            className="rounded-full bg-teal-900 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Cart ({cartCount})
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <section className="mb-8 overflow-hidden rounded-2xl bg-gradient-to-r from-teal-950 via-teal-900 to-emerald-900 p-7 text-white shadow-md sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
            New Festive Collection
          </p>
          <h2 className="mt-2 max-w-xl text-2xl font-bold leading-snug sm:text-4xl">
            Handpicked Ethnic Sets &amp; Silk Sarees for Every Occasion
          </h2>
          <p className="mt-3 max-w-lg text-sm text-teal-100">
            Easy 7-day return &amp; exchange, secure UPI checkout, and fast
            doorstep delivery across India.
          </p>
          <a
            href="#catalog"
            className="mt-5 inline-block rounded-full bg-amber-500 px-6 py-2.5 text-sm font-semibold text-teal-950 hover:bg-amber-400"
          >
            Shop Collection
          </a>
        </section>

        <div
          id="catalog"
          className="mb-6 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  category === cat
                    ? "bg-teal-900 text-white"
                    : "border border-stone-300 bg-white text-stone-700 hover:border-teal-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "default" | "low" | "high")
            }
            className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-700 outline-none focus:border-teal-800"
          >
            <option value="default">Sort: Featured</option>
            <option value="low">Price: Low to High</option>
            <option value="high">Price: High to Low</option>
          </select>
        </div>

        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProducts.map((dress) => {
            const currentSize = selectedSizes[dress.id] ?? dress.sizes[0];
            return (
              <article
                key={dress.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition hover:shadow-md"
              >
                <div className="relative flex h-56 items-center justify-center bg-gradient-to-br from-amber-50 via-stone-100 to-teal-50 p-6">
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-teal-900 shadow-sm">
                    {dress.category}
                  </span>
                  <div className="text-center">
                    <p className="text-3xl font-bold tracking-widest text-teal-900/25">
                      TD
                    </p>
                    <p className="mt-1 text-xs font-medium text-stone-500">
                      {dress.name}
                    </p>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="text-lg font-semibold text-stone-900">
                      {dress.name}
                    </h3>
                    <div className="mt-1.5 flex items-baseline gap-2">
                      <span className="text-xl font-bold text-teal-950">
                        ₹{dress.priceInr}
                      </span>
                      <span className="text-xs text-emerald-700">
                        In stock ({dress.stock})
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {dress.sizes.map((size) => (
                        <button
                          key={size}
                          onClick={() =>
                            setSelectedSizes((prev) => ({
                              ...prev,
                              [dress.id]: size,
                            }))
                          }
                          className={
                            currentSize === size
                              ? "rounded-md border border-teal-900 bg-teal-900 px-2.5 py-1 text-xs font-medium text-white"
                              : "rounded-md border border-stone-300 px-2.5 py-1 text-xs font-medium text-stone-700"
                          }
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={() => addToCart(dress)}
                    className="mt-5 w-full rounded-xl bg-teal-900 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
                  >
                    Add to Cart
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        {visibleProducts.length === 0 && (
          <p className="mt-8 rounded-xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-600">
            No dresses matched your search.
          </p>
        )}
      </main>

      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-md flex-col justify-between overflow-y-auto bg-white p-6 shadow-xl">
            <div>
              <div className="flex items-center justify-between border-b border-stone-200 pb-4">
                <h2 className="text-lg font-bold text-teal-950">
                  Shopping Bag ({cartCount})
                </h2>
                <button
                  onClick={() => setCartOpen(false)}
                  className="rounded-lg border border-stone-300 px-3 py-1 text-xs font-semibold text-stone-700"
                >
                  Close
                </button>
              </div>

              {cart.length === 0 ? (
                <p className="mt-6 text-sm text-stone-600">
                  Your bag is empty. Add a dress to continue.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.dress.id + "-" + item.size}
                      className="flex items-center justify-between rounded-xl border border-stone-200 p-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-stone-900">
                          {item.dress.name}
                        </p>
                        <p className="text-xs text-stone-500">
                          Size: {item.size} • ₹{item.dress.priceInr}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => updateQty(item.dress.id, item.size, -1)}
                          className="h-7 w-7 rounded border border-stone-300 font-bold"
                        >
                          -
                        </button>
                        <span className="w-5 text-center font-semibold">
                          {item.qty}
                        </span>
                        <button
                          onClick={() => updateQty(item.dress.id, item.size, 1)}
                          className="h-7 w-7 rounded border border-stone-300 font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}

                  <p className="pt-2 text-xs font-semibold uppercase tracking-wide text-stone-500">
                    Delivery Details
                  </p>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit Mobile Number"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                  <textarea
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Full Address, City, PIN Code"
                    className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              {status && (
                <p className="mt-4 rounded-lg bg-stone-100 p-3 text-sm font-medium text-teal-950">
                  {status}
                </p>
              )}
            </div>

            {cart.length > 0 && (
              <div className="mt-6 border-t border-stone-200 pt-4">
                <div className="flex items-center justify-between text-base font-bold">
                  <span>Total Payable</span>
                  <span>₹{totalInr}</span>
                </div>
                <button
                  onClick={handleCheckout}
                  disabled={loading}
                  className="mt-3 w-full rounded-xl bg-amber-600 py-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                >
                  {loading
                    ? "Opening UPI Checkout..."
                    : "Pay with PhonePe / GPay / UPI"}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <footer className="mt-14 border-t border-stone-200 bg-white px-4 py-6 text-center text-xs text-stone-600">
        <div className="mb-2 flex flex-wrap justify-center gap-5">
          <Link href="/privacy-policy" className="underline">
            Privacy Policy
          </Link>
          <Link href="/refund-policy" className="underline">
            Refund &amp; Return Policy
          </Link>
          <Link href="/terms" className="underline">
            Terms &amp; Conditions
          </Link>
        </div>
        <p>© Tanvir Dresses</p>
      </footer>
    </div>
  );
}
