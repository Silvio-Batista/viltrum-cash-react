import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '../components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { Store, Plus, Users, TrendingUp, ArrowDownLeft, Wallet } from 'lucide-react';
import { format, subMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

export default function Negocios() {
  const [clientOpen, setClientOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', document: '', monthly_due_day: '', monthly_amount: '', last_payment_date: '' });

  // Calcula status do cliente com base no vencimento
  const getClientStatus = (client) => {
    if (!client.monthly_due_day) return client.status || 'active';
    const today = new Date();
    const dueDay = Number(client.monthly_due_day);
    // Se já pagou este mês (last_payment_date no mês atual)
    if (client.last_payment_date) {
      const lastPay = new Date(client.last_payment_date);
      if (lastPay.getMonth() === today.getMonth() && lastPay.getFullYear() === today.getFullYear()) {
        return 'active';
      }
    }
    // Verifica se ainda está antes do vencimento neste mês
    if (today.getDate() < dueDay) return 'pending';
    return 'defaulting';
  };
  const queryClient = useQueryClient();

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => base44.entities.Client.list('-created_date', 100),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list('-created_date', 500),
  });

  const createClientMutation = useMutation({
    mutationFn: (data) => base44.entities.Client.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      setClientOpen(false);
      setForm({ name: '', email: '', phone: '', document: '' });
      toast.success('Cliente cadastrado!');
    }
  });

  const handleCreateClient = () => {
    if (!form.name || !form.email) return toast.error('Preencha nome e email');
    createClientMutation.mutate({ 
      ...form, 
      monthly_due_day: form.monthly_due_day ? Number(form.monthly_due_day) : undefined,
      monthly_amount: form.monthly_amount ? Number(form.monthly_amount) : undefined,
      status: 'active', total_debt: 0, total_paid: 0 
    });
  };

  const income = transactions.filter(t => ['pix_received', 'boleto_received', 'transfer_in'].includes(t.type));
  const expenses = transactions.filter(t => ['pix_sent', 'boleto_paid', 'card_purchase', 'transfer_out'].includes(t.type));
  const totalIncome = income.reduce((s, t) => s + (t.amount || 0), 0);
  const totalExpenses = expenses.reduce((s, t) => s + (t.amount || 0), 0);
  const profit = totalIncome - totalExpenses;

  // Monthly data
  const monthlyData = useMemo(() => {
    const now = new Date();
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
        lucro: mIncome - mExpenses,
        receita: mIncome,
        despesa: mExpenses,
      });
    }
    return months;
  }, [transactions]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Pequenos Negócios"
        description="Gestão financeira simplificada para seu negócio"
        actions={
          <Dialog open={clientOpen} onOpenChange={setClientOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Novo Cliente</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Cadastrar Cliente</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-4">
                <div><Label>Nome *</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Nome completo" /></div>
                <div><Label>E-mail *</Label><Input value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="email@exemplo.com" /></div>
                <div><Label>Telefone</Label><Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="(00) 00000-0000" /></div>
                <div><Label>CPF/CNPJ</Label><Input value={form.document} onChange={e => setForm({...form, document: e.target.value})} placeholder="000.000.000-00" /></div>
                <div><Label>Dia de Vencimento da Mensalidade</Label><Input type="number" min="1" max="31" value={form.monthly_due_day} onChange={e => setForm({...form, monthly_due_day: e.target.value})} placeholder="Ex: 10" /></div>
                <div><Label>Valor da Mensalidade (R$)</Label><Input type="number" value={form.monthly_amount} onChange={e => setForm({...form, monthly_amount: e.target.value})} placeholder="Ex: 150.00" /></div>
                <div><Label>Data do Último Pagamento</Label><Input type="date" value={form.last_payment_date} onChange={e => setForm({...form, last_payment_date: e.target.value})} /></div>
                <Button className="w-full" onClick={handleCreateClient}>Cadastrar</Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-accent" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Receitas</p>
              <p className="text-lg font-bold text-accent">R$ {totalIncome.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
              <ArrowDownLeft className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Despesas</p>
              <p className="text-lg font-bold">R$ {totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Lucro</p>
              <p className={`text-lg font-bold ${profit >= 0 ? 'text-accent' : 'text-destructive'}`}>
                R$ {profit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-chart-5/10 flex items-center justify-center">
              <Users className="w-5 h-5 text-chart-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Clientes</p>
              <p className="text-lg font-bold">{clients.length}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Profit chart */}
      <Card className="p-5">
        <h3 className="font-semibold mb-4">Fluxo de Caixa - Previsão Mensal</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <Tooltip formatter={(v) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} />
            <Bar dataKey="receita" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} name="Receita" />
            <Bar dataKey="despesa" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Despesa" />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Clients list */}
      <Card className="p-5">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" /> Clientes Cadastrados
        </h3>
        {clients.length === 0 ? (
          <p className="text-muted-foreground text-center py-8">Nenhum cliente cadastrado</p>
        ) : (
          <div className="space-y-2">
            {clients.map(c => {
              const status = getClientStatus(c);
              return (
                <div key={c.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">{c.name?.[0]?.toUpperCase()}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.email} {c.document && `• ${c.document}`}
                        {c.monthly_due_day && ` • Venc. dia ${c.monthly_due_day}`}
                        {c.monthly_amount && ` • R$ ${Number(c.monthly_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary" className={
                    status === 'active' ? 'bg-accent/10 text-accent' :
                    status === 'defaulting' ? 'bg-destructive/10 text-destructive' :
                    status === 'pending' ? 'bg-chart-3/10 text-chart-3' : 'bg-muted text-muted-foreground'
                  }>
                    {status === 'active' ? 'Ativo' : status === 'defaulting' ? 'Inadimplente' : status === 'pending' ? 'Pendente' : 'Inativo'}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}