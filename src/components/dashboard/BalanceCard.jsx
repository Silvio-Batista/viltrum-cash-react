import React from 'react';
import { Card } from '@/components/ui/card';
import { Eye, EyeOff, TrendingUp } from 'lucide-react';
import { useState } from 'react';

export default function BalanceCard({ balance, income, expenses }) {
  const [visible, setVisible] = useState(true);

  const formatCurrency = (val) => 
    visible ? `R$ ${val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '••••••';

  return (
    <Card className="relative overflow-hidden bg-gradient-to-br from-primary via-primary to-primary/80 text-primary-foreground p-6 md:p-8">
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-32 translate-x-32" />
      <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-24 -translate-x-24" />
      
      <div className="relative">
        <div className="flex items-center justify-between mb-6">
          <p className="text-primary-foreground/80 text-sm font-medium">Saldo disponível</p>
          <button onClick={() => setVisible(!visible)} className="p-1.5 rounded-lg hover:bg-white/10 transition-colors">
            {visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        </div>

        <p className="text-3xl md:text-4xl font-bold tracking-tight mb-8">
          {formatCurrency(balance)}
        </p>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-3.5 h-3.5 text-green-300" />
              <span className="text-xs text-primary-foreground/70">Receitas</span>
            </div>
            <p className="text-lg font-semibold">{formatCurrency(income)}</p>
          </div>
          <div className="bg-white/10 rounded-xl p-3 backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="w-3.5 h-3.5 text-red-300 rotate-180" />
              <span className="text-xs text-primary-foreground/70">Despesas</span>
            </div>
            <p className="text-lg font-semibold">{formatCurrency(expenses)}</p>
          </div>
        </div>
      </div>
    </Card>
  );
}