import Link from "next/link";
import { Show } from "@clerk/nextjs";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link
            href="/"
            className="text-2xl font-bold"
          >
            Settlement
          </Link>

          <div className="flex items-center gap-3">
            <Show when="signed-out">
              <Link
                href="/sign-in"
                className="rounded-lg px-4 py-2 text-sm font-medium"
              >
                Sign in
              </Link>

              <Link
                href="/sign-up"
                className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white"
              >
                Get started
              </Link>
            </Show>

            <Show when="signed-in">
              <Link
                href="/dashboard"
                className="rounded-lg bg-black px-4 py-2 text-sm font-medium text-white"
              >
                Open Settlement
              </Link>
            </Show>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="max-w-3xl">
          <p className="text-sm font-medium text-gray-500">
            Shared household expenses, simplified.
          </p>

          <h1 className="mt-4 text-5xl font-bold tracking-tight">
            Stop keeping track of who owes who in your head.
          </h1>

          <p className="mt-6 max-w-2xl text-lg leading-8 text-gray-600">
            Settlement helps roommates track shared expenses,
            split receipts, manage recurring bills, and simplify
            household debts into the fewest payments possible.
          </p>

          <div className="mt-8 flex gap-3">
            <Show when="signed-out">
              <Link
                href="/sign-up"
                className="rounded-lg bg-black px-6 py-3 font-medium text-white"
              >
                Create an account
              </Link>

              <Link
                href="/sign-in"
                className="rounded-lg border px-6 py-3 font-medium"
              >
                Sign in
              </Link>
            </Show>

            <Show when="signed-in">
              <Link
                href="/dashboard"
                className="rounded-lg bg-black px-6 py-3 font-medium text-white"
              >
                Go to dashboard
              </Link>
            </Show>
          </div>
        </div>
      </section>

      <section className="border-t bg-gray-50">
        <div className="mx-auto grid max-w-6xl grid-cols-3 gap-6 px-6 py-16">
          <div className="rounded-xl border bg-white p-6">
            <h2 className="text-lg font-semibold">
              Smarter debt settlement
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              Automatically simplify chains of debt so the
              household can settle with fewer payments.
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6">
            <h2 className="text-lg font-semibold">
              Itemized receipt splitting
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              Scan a receipt, review its items, and assign each
              purchase to the people who actually shared it.
            </p>
          </div>

          <div className="rounded-xl border bg-white p-6">
            <h2 className="text-lg font-semibold">
              Recurring household bills
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-600">
              Keep track of repeating bills and convert them
              into real expenses when they are due.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}