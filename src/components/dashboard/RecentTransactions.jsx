import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowUpRight, ArrowDownLeft, CreditCard, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const typeConfig = {
  pix_sent: { icon: ArrowUpRight, label: 'Pix Enviado', color: 'text-destructive' },
  pix_received: { icon: ArrowDownLeft, label: 'Pix Recebido', color: 'text-accent' },
  boleto_paid: { icon: FileText, label: 'Boleto Pago', color: 'text-destructive' },
  boleto_received: { icon: FileText, label: 'Boleto Recebido', color: 'text-accent' },
  card_purchase: { icon: CreditCard, label: 'Cartão', color: 'text-destructive' },
  transfer_in: { icon: ArrowDownLeft, label: 'Transferência', color: 'text-accent' },
  transfer_out: { icon: ArrowUpRight, label: 'Transferência', color: 'text-destructive' },
};

export default function RecentTransactions({ transactions }) {
  const isIncome = (type) => ['pix_received', 'boleto_received', 'transfer_in'].includes(type);

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-muted-foreground">Últimas transações</h3>
      </div>
      <div className="space-y-1">
        {transactions.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Nenhuma transação ainda</p>
        ) : (
          transactions.slice(0, 8).map((tx) => {
            const config = typeConfig[tx.type] || typeConfig.pix_sent;
            const Icon = config.icon;
            return (
              <div key={tx.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isIncome(tx.type) ? 'bg-accent/10' : 'bg-destructive/10'}`}>
                  <Icon className={`w-4 h-4 ${config.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{tx.description}</p>
                  <p className="text-xs text-muted-foreground">
                    {tx.date ? format(new Date(tx.date), "dd MMM, HH:mm", { locale: ptBR }) : config.label}
                  </p>
                </div>
                <p className={`text-sm font-semibold ${isIncome(tx.type) ? 'text-accent' : 'text-foreground'}`}>
                  {isIncome(tx.type) ? '+' : '-'} R$ {tx.amount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}