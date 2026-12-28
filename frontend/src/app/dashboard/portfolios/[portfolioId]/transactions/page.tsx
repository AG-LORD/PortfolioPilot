"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowDownRight, ArrowUpRight, Plus } from "lucide-react";
import { RecordTradeDialog } from "@/components/portfolio/PortfolioDialogs";
import { Button } from "@/components/ui/Button";
import {
  Breadcrumbs,
  Notice,
  PageContainer,
  PageTitle,
  PortfolioTabs,
  Section,
  Skeleton,
} from "@/components/ui/primitives";
import { apiFetch, getAccessToken } from "@/lib/api";
import { getErrorMessage } from "@/lib/errors";
import { cn } from "@/lib/cn";
import { formatDate, formatPrice, formatShares } from "@/lib/format";
import type { Portfolio, Transaction } from "@/lib/types/api";

export default function TransactionsPage() {
  const { portfolioId } = useParams<{ portfolioId: string }>();
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [transactions, setTransactions] = useState<Transaction[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recordOpen, setRecordOpen] = useState(false);

  const load = useCallback(async () => {
    const token = await getAccessToken();
    if (!token) {
      setError("You are signed out. Please log in again.");
      return;
    }
    try {
      setError(null);
      const [loadedPortfolio, loadedTransactions] = await Promise.all([
        apiFetch<Portfolio>(`/portfolios/${portfolioId}`, token),
        apiFetch<Transaction[]>(`/portfolios/${portfolioId}/transactions`, token),
      ]);
      setPortfolio(loadedPortfolio);
      setTransactions(loadedTransactions);
    } catch (err) {
      console.error("Failed to load transaction history:", err);
      setError(getErrorMessage(err, "Transaction history couldn't be loaded."));
    }
  }, [portfolioId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <PageContainer>
      <Breadcrumbs current={portfolio?.name ?? "Portfolio"} />
      <PageTitle title={portfolio?.name ?? "Transactions"} eyebrow="Transaction history" />
      <PortfolioTabs portfolioId={portfolioId} active="transactions" />

      {error && (
        <div className="mt-6">
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      <Section
        title="All transactions"
        action={
          <Button size="sm" onClick={() => setRecordOpen(true)}>
            <Plus size={14} aria-hidden="true" /> Record trade
          </Button>
        }
      >
        {transactions === null && <Skeleton className="h-64" />}
        {transactions !== null && transactions.length === 0 && (
          <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No transactions yet.
          </div>
        )}
        {transactions !== null && transactions.length > 0 && (
          <ul className="divide-y divide-border rounded-lg border border-border bg-card">
            {transactions.map((tx) => {
              const deposit = tx.transaction_type === "DEPOSIT";
              const buy = tx.transaction_type === "BUY";
              const title = deposit ? "Added capital" : `${buy ? "Bought" : "Sold"} ${tx.ticker}`;
              const detail = deposit
                ? formatPrice(tx.price)
                : `${formatShares(tx.quantity)} share${Number(tx.quantity) === 1 ? "" : "s"} at ${formatPrice(tx.price)}`;
              const Icon = deposit ? Plus : buy ? ArrowDownRight : ArrowUpRight;
              return (
                <li key={tx.id} className="flex items-center justify-between gap-4 p-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-md",
                        buy || deposit ? "bg-success/10 text-success" : "bg-muted text-muted-foreground",
                      )}
                    >
                      <Icon size={17} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold">{title}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(tx.occurred_at)} · {detail}
                        {Number(tx.fees) > 0 && ` · fees ${formatPrice(tx.fees)}`}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-success">Recorded</span>
                </li>
              );
            })}
          </ul>
        )}
      </Section>

      <RecordTradeDialog
        open={recordOpen}
        portfolioId={portfolioId}
        onClose={() => setRecordOpen(false)}
        onRecorded={load}
      />
    </PageContainer>
  );
}
