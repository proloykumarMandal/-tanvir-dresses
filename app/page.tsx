"use client";

import { useState } from "react";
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

const CATEGORIES = ["All", ...Array.from(new Set(PRODUCTS.map((p) => p.category)))];

export default function HomePage() {
  const [category, setCategory] = useState("All");
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  const visibleProducts =
    category === "All"
      ? PRODUCTS
      : PRODUCTS.filter((p) => p.category === category);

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
  }

  function removeItem(id: string, size: string) {
    setCart((prev) =>
      prev.filter((item) => !(item.dress.id === id && item.size === size))
    );
  }

  async function handleCheckout() {
    if (cart.length === 0) return;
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
        setStatus("Could not create order. Please check API keys and server.");
        return;
      }

      const rzp = new window.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: "Tanvir Dresses",
        description: "Online Dress Order",
        order_id: order.orderId,
        handler: async (response: Record<string, string>) => {
          const verifyRes = await fetch("/api/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          });
          const verified = await verifyRes.json();
          if (verified.verified) {
            setCart([]);
            setStatus(`Payment successful. Payment ID: ${verified.paymentId}`);
          } else {
            setStatus("Payment verification failed.");
          }
        },
        theme: { color: "#134e4a" },
      });

      rzp.open();
    } catch {
      setStatus("Something went wrong while starting payment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold tracking-wide text-teal-950">
            TANVIR DRESSES
          </h1>
          <p className="text-sm text-stone-600">
            PhonePe, Google Pay &amp; all UPI payments accepted
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                category === cat
                  ? "bg-teal-900 text-white"
                  : "border border-stone-300 bg-white text-stone-700"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </header>

      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {visibleProducts.map((dress) => {
          const currentSize = selectedSizes[dress.id] ?? dress.sizes[0];
          return (
            <article
              key={dress.id}
              className="flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
            >
              <div>
                <p className="text-xs font-medium uppercase text-amber-700">
                  {dress.category}
                </p>
                <h2 className="mt-1 text-lg font-semibold">{dress.name}</h2>
                <p className="mt-2 text-xl font-bold text-teal-950">
                  ₹{dress.priceInr}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {dress.sizes.map((size) => (
                    <button
                      key={size}
                      onClick={() =>
                        setSelectedSizes((prev) => ({
                          ...prev,
                          [dress.id]: size,
                        }))
                      }
                      className={`rounded border px-2.5 py-1 text-xs ${
                        currentSize === size
                          ? "border-teal-900 bg-teal-900 text-white"
                          : "border-stone-300 text-stone-700"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => addToCart(dress)}
                className="mt-5 w-full rounded-lg bg-teal-900 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
              >
                Add to Cart
              </button>
            </article>
          );
        })}
      </section>

      <section className="mt-10 rounded-xl border border-stone-200 bg-white p-6">
        <h2 className="text-lg font-bold">Your Cart</h2>
        {cart.length === 0 ? (
          <p className="mt-2 text-sm text-stone-600">No dresses added yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {cart.map((item) => (
              <div
                key={`${item.dress.id}-${item.size}`}
                className="flex items-center justify-between border-b border-stone-100 pb-2 text-sm"
              >
                <span>
                  {item.dress.name} ({item.size}) × {item.qty}
                </span>
                <div className="flex items-center gap-4">
                  <span className="font-semibold">
                    ₹{item.dress.priceInr * item.qty}
                  </span>
                  <button
                    onClick={() => removeItem(item.dress.id, item.size)}
                    className="text-xs text-red-600"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2 text-base font-bold">
              <span>Total</span>
              <span>₹{totalInr}</span>
            </div>
            <button
              onClick={handleCheckout}
              disabled={loading}
              className="mt-3 w-full rounded-lg bg-amber-600 py-3 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
            >
              {loading
                ? "Opening checkout..."
                : "Pay with PhonePe / GPay / UPI"}
            </button>
          </div>
        )}
        {status && (
          <p className="mt-4 rounded-lg bg-stone-100 p-3 text-sm font-medium text-teal-950">
            {status}
          </p>
        )}
      </section>

      <footer className="mt-10 flex flex-wrap gap-6 border-t border-stone-200 pt-5 text-sm text-stone-600">
        <Link href="/privacy-policy" className="underline">
          Privacy Policy
        </Link>
        <Link href="/refund-policy" className="underline">
          Refund &amp; Return Policy
        </Link>
        <Link href="/terms" className="underline">
          Terms &amp; Conditions
        </Link>
      </footer>
    </main>
  );
}
