import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '../components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Receipt, Search, CheckCircle2, Clock, AlertTriangle, QrCode, FileText, CreditCard } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const typeLabels = {
  pix_sent: 'Pix', pix_received: 'Pix', boleto_paid: 'Boleto', boleto_received: 'Boleto',
  card_purchase: 'Cartão', transfer_in: 'Transferência', transfer_out: 'Transferência',
};

const typeIcons = {
  pix_sent: QrCode, pix_received: QrCode, boleto_paid: FileText, boleto_received: FileText,
  card_purchase: CreditCard, transfer_in: Receipt, transfer_out: Receipt,
};

const statusConfig = {
  completed: { label: 'Confirmado', color: 'bg-accent/10 text-accent', icon: CheckCircle2 },
  pending: { label: 'Pendente', color: 'bg-chart-3/10 text-chart-3', icon: Clock },
  failed: { label: 'Falhou', color: 'bg-destructive/10 text-destructive', icon: AlertTriangle },
  cancelled: { label: 'Cancelado', color: 'bg-muted text-muted-foreground', icon: Clock },
};

export default function Pagamentos() {
  const [search, setSearch] = useState('');

  const { data: transactions = [] } = useQuery({
    queryKey: ['all-transactions'],
    queryFn: () => base44.entities.Transaction.list('-created_date', 200),
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['clients'],
    queryFn: () => base44.entities.Client.list('-created_date', 100),
  });

  const filtered = transactions.filter(t =>
    !search || t.description?.toLowerCase().includes(search.toLowerCase()) ||
    t.recipient_name?.toLowerCase().includes(search.toLowerCase())
  );

  const completed = filtered.filter(t => t.status === 'completed');
  const pending = filtered.filter(t => t.status === 'pending');
  const failed = filtered.filter(t => t.status === 'failed');

  const defaulters = clients.filter(c => c.status === 'defaulting');

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Acompanhamento de Pagamentos"
        description="Status em tempo real de todas as transações"
      />

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs text-muted-foreground">Total</p>
          <p className="text-2xl font-bold">{filtered.length}</p>
        </Card>
        <Card className="p-5 border-l-4 border-l-accent">
          <p className="text-xs text-muted-foreground">Confirmados</p>
          <p className="text-2xl font-bold text-accent">{completed.length}</p>
        </Card>
        <Card className="p-5 border-l-4 border-l-chart-3">
          <p className="text-xs text-muted-foreground">Pendentes</p>
          <p className="text-2xl font-bold text-chart-3">{pending.length}</p>
        </Card>
        <Card className="p-5 border-l-4 border-l-destructive">
          <p className="text-xs text-muted-foreground">Inadimplentes</p>
          <p className="text-2xl font-bold text-destructive">{defaulters.length}</p>
        </Card>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input 
          placeholder="Buscar por descrição ou destinatário..." 
          value={search} 
          onChange={e => setSearch(e.target.value)}
          className="pl-10"
        />
      </div>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">Todos ({filtered.length})</TabsTrigger>
          <TabsTrigger value="completed">Confirmados ({completed.length})</TabsTrigger>
          <TabsTrigger value="pending">Pendentes ({pending.length})</TabsTrigger>
        </TabsList>

        {['all', 'completed', 'pending'].map(tab => (
          <TabsContent key={tab} value={tab}>
            <TransactionList transactions={tab === 'all' ? filtered : filtered.filter(t => t.status === tab)} />
          </TabsContent>
        ))}
      </Tabs>

      {/* Defaulters */}
      {defaulters.length > 0 && (
        <Card className="p-5">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-destructive" /> Alertas de Inadimplência
          </h3>
          <div className="space-y-2">
            {defaulters.map(c => (
              <div key={c.id} className="flex items-center justify-between p-3 rounded-lg bg-destructive/5">
                <div>
                  <p className="text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.email}</p>
                </div>
                <p className="text-sm font-semibold text-destructive">
                  R$ {(c.total_debt || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function TransactionList({ transactions }) {
  if (transactions.length === 0) {
    return (
      <Card className="p-8 text-center">
        <Receipt className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <p className="text-muted-foreground">Nenhuma transação encontrada</p>
      </Card>
    );
  }

  return (
    <Card className="divide-y divide-border">
      {transactions.map(tx => {
        const Icon = typeIcons[tx.type] || Receipt;
        const sConfig = statusConfig[tx.status] || statusConfig.pending;
        const StatusIcon = sConfig.icon;
        const isIncome = ['pix_received', 'boleto_received', 'transfer_in'].includes(tx.type);

        return (
          <div key={tx.id} className="flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isIncome ? 'bg-accent/10' : 'bg-primary/10'}`}>
              <Icon className={`w-4 h-4 ${isIncome ? 'text-accent' : 'text-primary'}`} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{tx.description}</p>
              <p className="text-xs text-muted-foreground">
                {typeLabels[tx.type] || tx.type} • {tx.date ? format(new Date(tx.date), "dd/MM/yyyy HH:mm", { locale: ptBR }) : '—'}
              </p>
            </div>
            <div className="text-right flex items-center gap-3">
              <div>
                <p className={`text-sm font-semibold ${isIncome ? 'text-accent' : ''}`}>
                  {isIncome ? '+' : '-'} R$ {tx.amount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
                <Badge variant="secondary" className={`text-[10px] ${sConfig.color}`}>
                  <StatusIcon className="w-3 h-3 mr-0.5" />{sConfig.label}
                </Badge>
              </div>
            </div>
          </div>
        );
      })}
    </Card>
  );
}