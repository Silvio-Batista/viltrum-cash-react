import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '../components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, Plus, CheckCircle2, Clock, AlertTriangle, Calendar, Zap } from 'lucide-react';
import { format, isPast, parseISO, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

const categoryLabels = {
  moradia: 'Moradia', energia: 'Energia', agua: 'Água', internet: 'Internet',
  telefone: 'Telefone', seguro: 'Seguro', emprestimo: 'Empréstimo', cartao: 'Cartão',
  assinatura: 'Assinatura', outros: 'Outros'
};

const priorityConfig = {
  high: { label: 'Alta', color: 'bg-destructive/10 text-destructive' },
  medium: { label: 'Média', color: 'bg-chart-3/10 text-chart-3' },
  low: { label: 'Baixa', color: 'bg-accent/10 text-accent' },
};

export default function Lembretes() {
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: '', amount: '', due_date: '', category: 'outros',
    is_recurring: false, priority: 'medium', notify_email: true, notify_whatsapp: false
  });
  const queryClient = useQueryClient();

  const { data: reminders = [] } = useQuery({
    queryKey: ['reminders'],
    queryFn: () => base44.entities.BillReminder.list('-due_date', 100),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.BillReminder.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reminders'] });
      setCreateOpen(false);
      setForm({ title: '', amount: '', due_date: '', category: 'outros', is_recurring: false, priority: 'medium', notify_email: true, notify_whatsapp: false });
      toast.success('Lembrete criado!');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.BillReminder.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reminders'] }),
  });

  const handleCreate = () => {
    if (!form.title || !form.amount || !form.due_date) return toast.error('Preencha os campos obrigatórios');
    createMutation.mutate({ ...form, amount: parseFloat(form.amount), status: 'pending' });
  };

  const markPaid = (r) => {
    updateMutation.mutate({ id: r.id, data: { status: 'paid' } });
    toast.success('Conta marcada como paga!');
  };

  const processed = reminders.map(r => {
    if (r.status === 'pending' && r.due_date && isPast(parseISO(r.due_date))) {
      return { ...r, status: 'overdue' };
    }
    return r;
  }).sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return (priorityOrder[a.priority] || 1) - (priorityOrder[b.priority] || 1);
  });

  const pending = processed.filter(r => r.status === 'pending');
  const overdue = processed.filter(r => r.status === 'overdue');
  const paid = processed.filter(r => r.status === 'paid');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Lembretes de Contas"
        description="Nunca perca um vencimento"
        actions={
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Novo Lembrete</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Novo Lembrete</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-4">
                <div><Label>Nome da conta *</Label><Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Ex: Aluguel" /></div>
                <div><Label>Valor *</Label><Input type="number" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} placeholder="0,00" /></div>
                <div><Label>Vencimento *</Label><Input type="date" value={form.due_date} onChange={e => setForm({...form, due_date: e.target.value})} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Categoria</Label>
                    <Select value={form.category} onValueChange={v => setForm({...form, category: v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(categoryLabels).map(([k, v]) => (
                          <SelectItem key={k} value={k}>{v}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Prioridade</Label>
                    <Select value={form.priority} onValueChange={v => setForm({...form, priority: v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">Alta</SelectItem>
                        <SelectItem value="medium">Média</SelectItem>
                        <SelectItem value="low">Baixa</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <Label>Conta recorrente</Label>
                  <Switch checked={form.is_recurring} onCheckedChange={v => setForm({...form, is_recurring: v})} />
                </div>
                <Button className="w-full" onClick={handleCreate} disabled={createMutation.isPending}>Criar Lembrete</Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Calendar visual */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 border-l-4 border-l-destructive">
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="w-4 h-4 text-destructive" />
            <p className="text-xs text-muted-foreground">Vencidas</p>
          </div>
          <p className="text-2xl font-bold text-destructive">{overdue.length}</p>
        </Card>
        <Card className="p-5 border-l-4 border-l-chart-3">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-4 h-4 text-chart-3" />
            <p className="text-xs text-muted-foreground">Pendentes</p>
          </div>
          <p className="text-2xl font-bold text-chart-3">{pending.length}</p>
        </Card>
        <Card className="p-5 border-l-4 border-l-accent">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle2 className="w-4 h-4 text-accent" />
            <p className="text-xs text-muted-foreground">Pagas</p>
          </div>
          <p className="text-2xl font-bold text-accent">{paid.length}</p>
        </Card>
      </div>

      {/* Reminders list */}
      <Card className="divide-y divide-border">
        {processed.length === 0 ? (
          <div className="p-8 text-center">
            <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">Nenhum lembrete cadastrado</p>
          </div>
        ) : (
          processed.map(r => {
            const daysUntil = r.due_date ? differenceInDays(parseISO(r.due_date), new Date()) : null;
            const pConfig = priorityConfig[r.priority] || priorityConfig.medium;
            return (
              <div key={r.id} className="flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  r.status === 'paid' ? 'bg-accent/10' : r.status === 'overdue' ? 'bg-destructive/10' : 'bg-chart-3/10'
                }`}>
                  {r.status === 'paid' ? <CheckCircle2 className="w-4 h-4 text-accent" /> :
                   r.status === 'overdue' ? <AlertTriangle className="w-4 h-4 text-destructive" /> :
                   <Clock className="w-4 h-4 text-chart-3" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate">{r.title}</p>
                    <Badge variant="secondary" className={`text-[10px] ${pConfig.color}`}>{pConfig.label}</Badge>
                    {r.is_recurring && <Badge variant="outline" className="text-[10px]"><Zap className="w-3 h-3 mr-0.5" />Recorrente</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {categoryLabels[r.category] || r.category} • Venc: {r.due_date ? format(parseISO(r.due_date), "dd/MM/yyyy") : '—'}
                    {daysUntil !== null && r.status === 'pending' && ` • ${daysUntil} dias`}
                  </p>
                </div>
                <div className="text-right flex items-center gap-3">
                  <p className="text-sm font-semibold">R$ {r.amount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                  {r.status !== 'paid' && (
                    <Button size="sm" variant="outline" onClick={() => markPaid(r)}>Pagar</Button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </Card>
    </div>
  );
}