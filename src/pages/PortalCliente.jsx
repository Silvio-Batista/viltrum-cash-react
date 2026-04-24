import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '../components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Users, Search, FileText, QrCode, MessageCircle, Bell, CheckCircle2, Clock, AlertTriangle, ExternalLink } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';

export default function PortalCliente() {
  const [search, setSearch] = useState('');
  const queryClient = useQueryClient();

  const { data: boletos = [] } = useQuery({
    queryKey: ['boletos'],
    queryFn: () => base44.entities.Boleto.list('-created_date', 100),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list('-created_date', 100),
  });

  const filteredBoletos = boletos.filter(b =>
    !search || b.title?.toLowerCase().includes(search.toLowerCase()) ||
    b.recipient_name?.toLowerCase().includes(search.toLowerCase())
  );

  const pending = filteredBoletos.filter(b => b.status === 'pending');
  const paid = filteredBoletos.filter(b => b.status === 'paid');
  const overdue = filteredBoletos.filter(b => b.status === 'overdue');

  const payMutation = useMutation({
    mutationFn: (id) => base44.entities.Boleto.update(id, { status: 'paid' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['boletos'] });
      toast.success('Boleto marcado como pago!');
    },
  });

  const statusConfig = {
    pending: { label: 'Pendente', color: 'bg-chart-3/10 text-chart-3', icon: Clock },
    paid: { label: 'Pago', color: 'bg-accent/10 text-accent', icon: CheckCircle2 },
    overdue: { label: 'Vencido', color: 'bg-destructive/10 text-destructive', icon: AlertTriangle },
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Portal do Cliente"
        description="Consulte cobranças, parcelas e débitos"
      />

      {/* Quick access cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-5 text-center cursor-pointer hover:shadow-lg transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-2">
            <FileText className="w-6 h-6 text-primary" />
          </div>
          <p className="text-sm font-medium">2ª Via Boleto</p>
          <p className="text-xs text-muted-foreground">Automática</p>
        </Card>
        <Card className="p-5 text-center cursor-pointer hover:shadow-lg transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center mx-auto mb-2">
            <QrCode className="w-6 h-6 text-accent" />
          </div>
          <p className="text-sm font-medium">Pagar via Pix</p>
          <p className="text-xs text-muted-foreground">Instantâneo</p>
        </Card>
        <Card className="p-5 text-center cursor-pointer hover:shadow-lg transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-chart-5/10 flex items-center justify-center mx-auto mb-2">
            <MessageCircle className="w-6 h-6 text-chart-5" />
          </div>
          <p className="text-sm font-medium">Chat Suporte</p>
          <p className="text-xs text-muted-foreground">Online</p>
        </Card>
        <Card className="p-5 text-center cursor-pointer hover:shadow-lg transition-shadow">
          <div className="w-12 h-12 rounded-xl bg-chart-3/10 flex items-center justify-center mx-auto mb-2">
            <Bell className="w-6 h-6 text-chart-3" />
          </div>
          <p className="text-sm font-medium">Notificações</p>
          <p className="text-xs text-muted-foreground">Automáticas</p>
        </Card>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 border-l-4 border-l-chart-3">
          <p className="text-xs text-muted-foreground">Pendentes</p>
          <p className="text-2xl font-bold text-chart-3">{pending.length}</p>
          <p className="text-xs text-muted-foreground mt-1">
            R$ {pending.reduce((s, b) => s + (b.amount || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </Card>
        <Card className="p-5 border-l-4 border-l-destructive">
          <p className="text-xs text-muted-foreground">Vencidos</p>
          <p className="text-2xl font-bold text-destructive">{overdue.length}</p>
          <p className="text-xs text-muted-foreground mt-1">
            R$ {overdue.reduce((s, b) => s + (b.amount || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </Card>
        <Card className="p-5 border-l-4 border-l-accent">
          <p className="text-xs text-muted-foreground">Pagos</p>
          <p className="text-2xl font-bold text-accent">{paid.length}</p>
          <p className="text-xs text-muted-foreground mt-1">
            R$ {paid.reduce((s, b) => s + (b.amount || 0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input 
          placeholder="Buscar por descrição ou nome..." 
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Boletos/Debts */}
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">Todos ({filteredBoletos.length})</TabsTrigger>
          <TabsTrigger value="pending">Pendentes ({pending.length})</TabsTrigger>
          <TabsTrigger value="overdue">Vencidos ({overdue.length})</TabsTrigger>
          <TabsTrigger value="paid">Pagos ({paid.length})</TabsTrigger>
        </TabsList>

        {['all', 'pending', 'overdue', 'paid'].map(tab => (
          <TabsContent key={tab} value={tab}>
            <Card className="divide-y divide-border">
              {(tab === 'all' ? filteredBoletos : filteredBoletos.filter(b => b.status === tab)).map(b => {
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
                    <div className="text-right flex items-center gap-2">
                      <div>
                        <p className="text-sm font-semibold">R$ {b.amount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        <Badge variant="secondary" className={`text-[10px] ${config.color}`}>{config.label}</Badge>
                      </div>
                      {b.status !== 'paid' && (
                        <Button size="sm" variant="outline" onClick={() => payMutation.mutate(b.id)} disabled={payMutation.isPending}>
                          <ExternalLink className="w-3 h-3 mr-1" />Pagar
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
              {filteredBoletos.length === 0 && (
                <div className="p-8 text-center">
                  <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">Nenhum registro encontrado</p>
                </div>
              )}
            </Card>
          </TabsContent>
        ))}
      </Tabs>

      {/* Recent payments */}
      <Card className="p-5">
        <h3 className="font-semibold mb-4">Histórico de Pagamentos Recentes</h3>
        {transactions.slice(0, 5).map(tx => (
          <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50">
            <div>
              <p className="text-sm font-medium">{tx.description}</p>
              <p className="text-xs text-muted-foreground">{tx.date ? format(new Date(tx.date), "dd/MM/yyyy") : '—'}</p>
            </div>
            <p className="text-sm font-semibold">R$ {tx.amount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          </div>
        ))}
        {transactions.length === 0 && <p className="text-muted-foreground text-center py-4">Sem pagamentos recentes</p>}
      </Card>
    </div>
  );
}