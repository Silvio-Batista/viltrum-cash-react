import React from 'react';
import { Card } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { QrCode, FileText, CreditCard, ArrowRightLeft, Bell, PieChart } from 'lucide-react';

const actions = [
  { icon: QrCode, label: 'Pix', path: '/pix', color: 'bg-chart-2/10 text-chart-2' },
  { icon: FileText, label: 'Boleto', path: '/boletos', color: 'bg-chart-1/10 text-chart-1' },
  { icon: CreditCard, label: 'Cartões', path: '/carteira', color: 'bg-chart-5/10 text-chart-5' },
  { icon: ArrowRightLeft, label: 'Transferir', path: '/pix', color: 'bg-chart-3/10 text-chart-3' },
  { icon: Bell, label: 'Lembretes', path: '/lembretes', color: 'bg-chart-4/10 text-chart-4' },
  { icon: PieChart, label: 'Relatórios', path: '/organizacao', color: 'bg-primary/10 text-primary' },
];

export default function QuickActions() {
  return (
    <Card className="p-5">
      <h3 className="text-sm font-semibold text-muted-foreground mb-4">Ações rápidas</h3>
      <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
        {actions.map((action) => (
          <Link
            key={action.path + action.label}
            to={action.path}
            className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-muted transition-colors group"
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${action.color} group-hover:scale-110 transition-transform`}>
              <action.icon className="w-5 h-5" />
            </div>
            <span className="text-xs font-medium text-muted-foreground">{action.label}</span>
          </Link>
        ))}
      </div>
    </Card>
  );
}