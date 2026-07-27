// app/(admin)/budget/page.tsx
import { SummaryCards } from '@/components/budget/SummaryCards';
import { PaymentMethodSplit } from '@/components/budget/PaymentMethodSplit';
import { AddExpenseForm } from '@/components/budget/AddExpenseForm';
import { ExpensesList } from '@/components/budget/ExpensesList';

export default function BudgetPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">Смета проекта</h1>
      <SummaryCards />
      <PaymentMethodSplit />
      <AddExpenseForm />
      <ExpensesList />
    </div>
  );
}
