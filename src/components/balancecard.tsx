type BalanceCardProps = {
  title: string;
  amount: string;
  message?: string;
};

export default function BalanceCard({
  title,
  amount,
  message,
}: BalanceCardProps) {
  return (
    <div className="rounded-xl border bg-white p-6">
      <p className="text-sm text-gray-500">{title}</p>
      <p className="mt-2 text-3xl font-bold">{amount}</p>

      {message && (
        <p className="mt-2 text-sm text-gray-500">
          {message}
        </p>
      )}
    </div>
  );
}