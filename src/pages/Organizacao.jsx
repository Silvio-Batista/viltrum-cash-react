import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '../components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Target, Plus, TrendingUp, ArrowUpDown, Calculator, Wallet } from 'lucide-react';
import { format, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

export default function Organizacao() {
  const [goalOpen, setGoalOpen] = useState(false);
  const [form, setForm] = useState({ title: '', target_amount: '', category: 'economia', month: '' });
  const queryClient = useQueryClient();

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list('-created_date', 500),
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['goals'],
    queryFn: () => base44.entities.FinancialGoal.list('-created_date', 20),
  });

  const createGoalMutation = useMutation({
    mutationFn: (data) => base44.entities.FinancialGoal.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] });
      setGoalOpen(false);
      setForm({ title: '', target_amount: '', category: 'economia', month: '' });
      toast.success('Meta criada!');
    }
  });

  const handleCreateGoal = () => {
    if (!form.title || !form.target_amount) return toast.error('Preencha os campos');
    createGoalMutation.mutate({ ...form, target_amount: parseFloat(form.target_amount), status: 'active' });
  };

  const now = new Date();
  const income = transactions.filter(t => ['pix_received', 'boleto_received', 'transfer_in'].includes(t.type));
  const expenses = transactions.filter(t => ['pix_sent', 'boleto_paid', 'card_purchase', 'transfer_out'].includes(t.type));

  const totalIncome = income.reduce((s, t) => s + (t.amount || 0), 0);
  const totalExpenses = expenses.reduce((s, t) => s + (t.amount || 0), 0);

  // Fixed vs Variable
  const fixedCategories = ['moradia', 'seguro', 'emprestimo', 'assinatura'];
  const fixedExpenses = expenses.filter(t => fixedCategories.includes(t.category)).reduce((s, t) => s + (t.amount || 0), 0);
  const variableExpenses = totalExpenses - fixedExpenses;

  // Cash flow by month
  const cashFlowData = useMemo(() => {
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const month = subMonths(now, i);
      const mIncome = income.filter(t => {
        if (!t.date) return false;
        const d = new Date(t.date);
        return d.getMonth() === month.getMonth() && d.getFullYear() === month.getFullYear();
      }).reduce((s, t) => s + (t.amount || 0), 0);
      const mExpenses = expenses.filter(t => {
        if (!t.date) return false;
        const d = new Date(t.date);
        return d.getMonth() === month.getMonth() && d.getFullYear() === month.getFullYear();
      }).reduce((s, t) => s + (t.amount || 0), 0);
      months.push({
        name: format(month, 'MMM', { locale: ptBR }),
        receita: mIncome,
        despesa: mExpenses,
        saldo: mIncome - mExpenses,
      });
    }
    return months;
  }, [transactions]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Organização Financeira"
        description="Planeje e controle suas finanças"
        actions={
          <Dialog open={goalOpen} onOpenChange={setGoalOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Nova Meta</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Nova Meta Financeira</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-4">
                <div><Label>Título *</Label><Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Ex: Reserva de emergência" /></div>
                <div><Label>Valor alvo *</Label><Input type="number" value={form.target_amount} onChange={e => setForm({...form, target_amount: e.target.value})} placeholder="0,00" /></div>
                <div>
                  <Label>Categoria</Label>
                  <Select value={form.category} onValueChange={v => setForm({...form, category: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="economia">Economia</SelectItem>
                      <SelectItem value="investimento">Investimento</SelectItem>
                      <SelectItem value="emergencia">Emergência</SelectItem>
                      <SelectItem value="viagem">Viagem</SelectItem>
                      <SelectItem value="educacao">Educação</SelectItem>
                      <SelectItem value="outros">Outros</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full" onClick={handleCreateGoal}>Criar Meta</Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Dashboard cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">Receita Total</p>
          <p className="text-xl font-bold text-accent mt-1">R$ {totalIncome.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">Despesa Total</p>
          <p className="text-xl font-bold mt-1">R$ {totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">Gastos Fixos</p>
          <p className="text-xl font-bold text-chart-1 mt-1">R$ {fixedExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">Gastos Variáveis</p>
          <p className="text-xl font-bold text-chart-3 mt-1">R$ {variableExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
        </Card>
      </div>

      {/* Cash flow chart */}
      <Card className="p-5">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary" /> Fluxo de Caixa em Tempo Real
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={cashFlowData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <Tooltip formatter={(v) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} />
            <Bar dataKey="receita" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} name="Receita" />
            <Bar dataKey="despesa" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Despesa" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Financial Goals */}
      <Card className="p-5">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Target className="w-5 h-5 text-primary" /> Metas Financeiras
        </h3>
        {goals.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">Nenhuma meta definida ainda</p>
        ) : (
          <div className="space-y-4">
            {goals.map(goal => {
              const pct = goal.target_amount > 0 ? Math.min((goal.current_amount || 0) / goal.target_amount * 100, 100) : 0;
              return (
                <div key={goal.id} className="p-4 rounded-lg border border-border">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-medium">{goal.title}</p>
                      <p className="text-xs text-muted-foreground capitalize">{goal.category}</p>
                    </div>
                    <p className="text-sm font-semibold">
                      R$ {(goal.current_amount || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / R$ {goal.target_amount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                  <Progress value={pct} className="h-2" />
                  <p className="text-xs text-muted-foreground mt-1">{pct.toFixed(0)}% concluído</p>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Investment simulator */}
      <Card className="p-5">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Calculator className="w-5 h-5 text-primary" /> Simulador de Economia
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          Se você economizar <span className="font-semibold text-foreground">R$ 500</span> por mês com taxa de <span className="font-semibold text-foreground">1% a.m.</span>, em 12 meses terá:
        </p>
        <p className="text-3xl font-bold text-accent">R$ 6.341,25</p>
        <p className="text-xs text-muted-foreground mt-1">Rendimento estimado: R$ 341,25</p>
      </Card>
    </div>
  );
}