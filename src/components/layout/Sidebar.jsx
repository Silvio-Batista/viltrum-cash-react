vimport React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, QrCode, FileText, Wallet, Bell, 
  CreditCard, PieChart, Receipt, GraduationCap, 
  Store, Users, ChevronLeft, ChevronRight, LogOut,
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { cn } from '@/lib/utils';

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
  { icon: Users, label: 'Portal Cliente', path: '/portal-cliente' },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  return (
    <aside className={cn(
      "fixed left-0 top-0 h-full bg-sidebar text-sidebar-foreground z-50 transition-all duration-300 flex flex-col",
      collapsed ? "w-[72px]" : "w-[260px]"
    )}>
      {/* Logo */}
      <div className="flex items-center justify-center gap-3 px-2 h-36 border-b border-sidebar-border">
        <img 
          src="https://media.base44.com/images/public/69ea6c4c8a88a7b0630fbbf0/b70b3a362_image.png" 
          alt="ViltrumCash" 
          className={cn("object-contain flex-shrink-0", collapsed ? "w-12 h-12" : "h-32 w-auto max-w-[250px]")}
        />
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group",
                isActive 
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-lg shadow-primary/20" 
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              )}
            >
              <item.icon className={cn("w-5 h-5 flex-shrink-0", isActive && "drop-shadow-sm")} />
              {!collapsed && (
                <span className="text-sm font-medium truncate">{item.label}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-sidebar-border space-y-1">
        <button
          onClick={() => base44.auth.logout()}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg w-full text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-all"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!collapsed && <span className="text-sm">Sair</span>}
        </button>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg w-full text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-all"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
          {!collapsed && <span className="text-sm">Recolher</span>}
        </button>
      </div>
    </aside>
  );
}