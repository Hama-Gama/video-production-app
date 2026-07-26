// app/(admin)/budget/page.tsx
import { AddExpenseForm } from '@/components/budget/AddExpenseForm';
import { ExpensesList } from '@/components/budget/ExpensesList';

// Минимальная версия — просто добавить/увидеть/удалить статью расходов.
// Сводные карточки, разбивка Kaspi/Наличные/Иностр. карта, "сколько снять
// налом" — это День 7-8 (v_financial_summary + PaymentMethodSplit + SummaryCards).
export default function BudgetPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">Смета проекта</h1>
      <AddExpenseForm />
      <ExpensesList />
    </div>
  );
}
