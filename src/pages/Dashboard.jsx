import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import BalanceCard from '../components/dashboard/BalanceCard';
import QuickActions from '../components/dashboard/QuickActions';
import RecentTransactions from '../components/dashboard/RecentTransactions';
import StatCard from '../components/shared/StatCard';
import { Wallet, TrendingUp, ArrowDownLeft, AlertTriangle } from 'lucide-react';

export default function Dashboard() {
  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list('-created_date', 50),
  });

  const { data: boletos = [] } = useQuery({
    queryKey: ['boletos'],
    queryFn: () => base44.entities.Boleto.list('-created_date', 50),
  });

  const { data: reminders = [] } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => base44.entities.BillReminder.list('-due_date', 20),
  });

  const income = transactions
    .filter(t => ['pix_received', 'boleto_received', 'transfer_in'].includes(t.type))
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const expenses = transactions
    .filter(t => ['pix_sent', 'boleto_paid', 'card_purchase', 'transfer_out'].includes(t.type))
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const balance = income - expenses;
  const pendingBoletos = boletos.filter(b => b.status === 'pending').length;
  const upcomingBills = reminders.filter(r => r.status === 'pending').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Visão geral das suas finanças</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <BalanceCard balance={balance} income={income} expenses={expenses} />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
          <StatCard 
            title="Boletos Pendentes" 
            value={pendingBoletos} 
            icon={Wallet}
          />
          <StatCard 
            title="Contas a Vencer" 
            value={upcomingBills} 
            icon={AlertTriangle}
          />
        </div>
      </div>

      <QuickActions />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentTransactions transactions={transactions} />
        <div className="space-y-4">
          <StatCard 
            title="Total Receitas" 
            value={`R$ ${income.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} 
            icon={TrendingUp}
            trend="+12% vs mês anterior"
            trendUp
          />
          <StatCard 
            title="Total Despesas" 
            value={`R$ ${expenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} 
            icon={ArrowDownLeft}
            trend="-5% vs mês anterior"
            trendUp
          />
        </div>
      </div>
    </div>
  );
}