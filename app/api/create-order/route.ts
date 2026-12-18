import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { PRODUCTS } from "@/lib/products";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(req: Request) {
  const { items } = (await req.json()) as {
    items: { id: string; qty: number }[];
  };

  if (!items || items.length === 0) {
    return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
  }

  let totalInr = 0;
  for (const item of items) {
    const product = PRODUCTS.find((p) => p.id === item.id);
    if (!product || item.qty < 1) {
      return NextResponse.json({ error: "Invalid product" }, { status: 400 });
    }
    totalInr += product.priceInr * item.qty;
  }

  const order = await razorpay.orders.create({
    amount: totalInr * 100,
    currency: "INR",
    receipt: `td_${Date.now()}`,
  });

  return NextResponse.json({
    orderId: order.id,
    amount: order.amount,
    currency: order.currency,
  });
}
