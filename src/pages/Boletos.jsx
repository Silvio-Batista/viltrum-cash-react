import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '../components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FileText, Plus, CheckCircle2, Clock, AlertTriangle, Copy, ExternalLink } from 'lucide-react';
import { format, isPast, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

const statusConfig = {
  pending: { label: 'Pendente', color: 'bg-chart-3/10 text-chart-3', icon: Clock },
  paid: { label: 'Pago', color: 'bg-accent/10 text-accent', icon: CheckCircle2 },
  overdue: { label: 'Vencido', color: 'bg-destructive/10 text-destructive', icon: AlertTriangle },
  cancelled: { label: 'Cancelado', color: 'bg-muted text-muted-foreground', icon: Clock },
};

export default function Boletos() {
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ title: '', amount: '', due_date: '', recipient_name: '', client_email: '' });
  const queryClient = useQueryClient();

  const { data: boletos = [] } = useQuery({
    queryKey: ['boletos'],
    queryFn: () => base44.entities.Boleto.list('-created_date', 100),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Boleto.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boletos'] });
      setCreateOpen(false);
      setForm({ title: '', amount: '', due_date: '', recipient_name: '', client_email: '' });
      toast.success('Boleto emitido com sucesso!');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Boleto.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['boletos'] }),
  });

  const handleCreate = () => {
    if (!form.title || !form.amount || !form.due_date) return toast.error('Preencha os campos obrigatórios');
    createMutation.mutate({
      ...form,
      amount: parseFloat(form.amount),
      status: 'pending',
      barcode: Math.random().toString().slice(2, 50),
    });
  };

  const markAsPaid = (boleto) => {
    updateMutation.mutate({ id: boleto.id, data: { status: 'paid' } });
    toast.success('Boleto marcado como pago');
  };

  // Auto-check overdue
  const processedBoletos = boletos.map(b => {
    if (b.status === 'pending' && b.due_date && isPast(parseISO(b.due_date))) {
      return { ...b, status: 'overdue' };
    }
    return b;
  });

  const paid = processedBoletos.filter(b => b.status === 'paid');
  const pending = processedBoletos.filter(b => b.status === 'pending');
  const overdue = processedBoletos.filter(b => b.status === 'overdue');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Boletos"
        description="Emissão e controle de boletos"
        actions={
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Emitir Boleto</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Emitir Novo Boleto</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-4">
                <div><Label>Descrição *</Label><Input value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Ex: Mensalidade" /></div>
                <div><Label>Valor *</Label><Input type="number" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} placeholder="0,00" /></div>
                <div><Label>Vencimento *</Label><Input type="date" value={form.due_date} onChange={e => setForm({...form, due_date: e.target.value})} /></div>
                <div><Label>Destinatário</Label><Input value={form.recipient_name} onChange={e => setForm({...form, recipient_name: e.target.value})} placeholder="Nome" /></div>
                <div><Label>E-mail do cliente</Label><Input value={form.client_email} onChange={e => setForm({...form, client_email: e.target.value})} placeholder="email@exemplo.com" /></div>
                <Button className="w-full" onClick={handleCreate} disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Emitindo...' : 'Emitir Boleto'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 border-l-4 border-l-accent">
          <p className="text-xs text-muted-foreground">Pagos</p>
          <p className="text-2xl font-bold text-accent">{paid.length}</p>
        </Card>
        <Card className="p-5 border-l-4 border-l-chart-3">
          <p className="text-xs text-muted-foreground">Pendentes</p>
          <p className="text-2xl font-bold text-chart-3">{pending.length}</p>
        </Card>
        <Card className="p-5 border-l-4 border-l-destructive">
          <p className="text-xs text-muted-foreground">Vencidos</p>
          <p className="text-2xl font-bold text-destructive">{overdue.length}</p>
        </Card>
      </div>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">Todos ({processedBoletos.length})</TabsTrigger>
          <TabsTrigger value="pending">Pendentes ({pending.length})</TabsTrigger>
          <TabsTrigger value="paid">Pagos ({paid.length})</TabsTrigger>
          <TabsTrigger value="overdue">Vencidos ({overdue.length})</TabsTrigger>
        </TabsList>
        {['all', 'pending', 'paid', 'overdue'].map(tab => (
          <TabsContent key={tab} value={tab}>
            <BoletoList 
              boletos={tab === 'all' ? processedBoletos : processedBoletos.filter(b => b.status === tab)} 
              onMarkPaid={markAsPaid}
            />
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

function BoletoList({ boletos, onMarkPaid }) {
  if (boletos.length === 0) {
    return (
      <Card className="p-8 text-center">
        <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <p className="text-muted-foreground">Nenhum boleto encontrado</p>
      </Card>
    );
  }

  return (
    <Card className="divide-y divide-border">
      {boletos.map(b => {
        const config = statusConfig[b.status] || statusConfig.pending;
        const StatusIcon = config.icon;
        return (
          <div key={b.id} className="flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${config.color}`}>
              <StatusIcon className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{b.title}</p>
              <p className="text-xs text-muted-foreground">
                Venc: {b.due_date ? format(parseISO(b.due_date), "dd/MM/yyyy") : '—'}
                {b.recipient_name && ` • ${b.recipient_name}`}
              </p>
            </div>
            <div className="text-right flex items-center gap-3">
              <div>
                <p className="text-sm font-semibold">R$ {b.amount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                <Badge variant="secondary" className={`text-[10px] ${config.color}`}>{config.label}</Badge>
              </div>
              {b.status !== 'paid' && (
                <Button size="sm" variant="outline" onClick={() => onMarkPaid(b)}>Pagar</Button>
              )}
            </div>
          </div>
        );
      })}
    </Card>
  );
}