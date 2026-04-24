import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, QrCode, FileText, Wallet, Bell, 
  CreditCard, PieChart, Receipt, GraduationCap, 
  Store, Users, Shield, Menu
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: QrCode, label: 'Pix', path: '/pix' },
  { icon: FileText, label: 'Boletos', path: '/boletos' },
  { icon: Wallet, label: 'Gastos', path: '/gastos' },
  { icon: Bell, label: 'Lembretes', path: '/lembretes' },
  { icon: CreditCard, label: 'Carteira', path: '/carteira' },
  { icon: PieChart, label: 'Organização', path: '/organizacao' },
  { icon: Receipt, label: 'Pagamentos', path: '/pagamentos' },
  { icon: GraduationCap, label: 'Educação', path: '/educacao' },
  { icon: Store, label: 'Negócios', path: '/negocios' },
  { icon: Users, label: 'Portal', path: '/portal-cliente' },
];

const bottomTabs = navItems.slice(0, 5);

export default function MobileNav() {
  const location = useLocation();

  return (
    <>
      {/* Top bar */}
      <div className="fixed top-0 left-0 right-0 h-14 bg-card border-b border-border flex items-center justify-between px-4 z-40">
        <div className="flex items-center gap-2">
          <img 
            src="https://media.base44.com/images/public/69ea6c4c8a88a7b0630fbbf0/b70b3a362_image.png" 
            alt="ViltrumCash" 
            className="h-9 w-auto object-contain"
          />
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <button className="p-2 rounded-lg hover:bg-muted">
              <Menu className="w-5 h-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72 p-0">
            <nav className="py-6 px-4 space-y-1">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      "flex items-center gap-3 px-3 py-3 rounded-lg transition-all",
                      isActive 
                        ? "bg-primary text-primary-foreground" 
                        : "text-muted-foreground hover:bg-muted"
                    )}
                  >
                    <item.icon className="w-5 h-5" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </SheetContent>
        </Sheet>
      </div>

      {/* Bottom tabs */}
      <div className="fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-border flex items-center justify-around z-40">
        {bottomTabs.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center gap-0.5 py-1 px-3 rounded-lg transition-all",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Spacers */}
      <div className="h-14" />
    </>
  );
}