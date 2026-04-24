import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '../components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { CreditCard, Plus, Shield, Eye, EyeOff, Fingerprint, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const brandColors = {
  visa: 'from-blue-600 to-blue-800',
  mastercard: 'from-orange-500 to-red-600',
  elo: 'from-yellow-500 to-yellow-700',
  amex: 'from-emerald-500 to-emerald-700',
};

export default function Carteira() {
  const [createOpen, setCreateOpen] = useState(false);
  const [showNumbers, setShowNumbers] = useState(false);
  const [form, setForm] = useState({ card_name: '', card_type: 'credit', last_digits: '', brand: 'visa', limit_total: '', expiry_date: '' });
  const queryClient = useQueryClient();

  const { data: cards = [] } = useQuery({
    queryKey: ['cards'],
    queryFn: () => base44.entities.Card.list('-created_date', 20),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => base44.entities.Transaction.list('-created_date', 50),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Card.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cards'] });
      setCreateOpen(false);
      setForm({ card_name: '', card_type: 'credit', last_digits: '', brand: 'visa', limit_total: '', expiry_date: '' });
      toast.success('Cartão adicionado!');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Card.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cards'] });
      toast.success('Cartão removido');
    }
  });

  const handleCreate = () => {
    if (!form.card_name || !form.last_digits) return toast.error('Preencha os campos obrigatórios');
    createMutation.mutate({ ...form, limit_total: parseFloat(form.limit_total) || 0, limit_used: 0, is_active: true });
  };

  const totalLimit = cards.reduce((s, c) => s + (c.limit_total || 0), 0);
  const totalUsed = cards.reduce((s, c) => s + (c.limit_used || 0), 0);

  const cardTransactions = transactions.filter(t => t.type === 'card_purchase').slice(0, 10);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Carteira Digital"
        description="Centralize seus cartões e pagamentos"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowNumbers(!showNumbers)}>
              {showNumbers ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
              {showNumbers ? 'Ocultar' : 'Mostrar'}
            </Button>
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="w-4 h-4 mr-2" />Adicionar Cartão</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Adicionar Cartão</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-4">
                  <div><Label>Nome do cartão *</Label><Input value={form.card_name} onChange={e => setForm({...form, card_name: e.target.value})} placeholder="Ex: Nubank Crédito" /></div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Tipo</Label>
                      <Select value={form.card_type} onValueChange={v => setForm({...form, card_type: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="credit">Crédito</SelectItem>
                          <SelectItem value="debit">Débito</SelectItem>
                          <SelectItem value="virtual">Virtual</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Bandeira</Label>
                      <Select value={form.brand} onValueChange={v => setForm({...form, brand: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="visa">Visa</SelectItem>
                          <SelectItem value="mastercard">Mastercard</SelectItem>
                          <SelectItem value="elo">Elo</SelectItem>
                          <SelectItem value="amex">Amex</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div><Label>Últimos 4 dígitos *</Label><Input maxLength={4} value={form.last_digits} onChange={e => setForm({...form, last_digits: e.target.value})} placeholder="1234" /></div>
                  <div><Label>Limite total</Label><Input type="number" value={form.limit_total} onChange={e => setForm({...form, limit_total: e.target.value})} placeholder="0,00" /></div>
                  <div><Label>Validade</Label><Input value={form.expiry_date} onChange={e => setForm({...form, expiry_date: e.target.value})} placeholder="MM/AA" /></div>
                  <Button className="w-full" onClick={handleCreate}>Adicionar</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      {/* Security banner */}
      <Card className="p-4 bg-primary/5 border-primary/20">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Fingerprint className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold">Segurança ativa</p>
            <p className="text-xs text-muted-foreground">Biometria e autenticação em duas etapas habilitadas</p>
          </div>
          <Shield className="w-5 h-5 text-accent ml-auto" />
        </div>
      </Card>

      {/* Limit overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="p-5">
          <p className="text-xs text-muted-foreground mb-1">Limite Total</p>
          <p className="text-2xl font-bold">R$ {totalLimit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground mb-1">Limite Disponível</p>
          <p className="text-2xl font-bold text-accent">R$ {(totalLimit - totalUsed).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          <Progress value={totalLimit > 0 ? (totalUsed / totalLimit * 100) : 0} className="mt-3 h-2" />
        </Card>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map(card => (
          <Card key={card.id} className={`relative overflow-hidden bg-gradient-to-br ${brandColors[card.brand] || brandColors.visa} text-white p-6 min-h-[180px] flex flex-col justify-between`}>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs text-white/70">{card.card_type === 'credit' ? 'Crédito' : card.card_type === 'debit' ? 'Débito' : 'Virtual'}</p>
                <p className="font-semibold">{card.card_name}</p>
              </div>
              <Button size="icon" variant="ghost" className="text-white/70 hover:text-white hover:bg-white/10 h-8 w-8" onClick={() => deleteMutation.mutate(card.id)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-lg tracking-[0.2em] font-mono">
              •••• •••• •••• {showNumbers ? card.last_digits : '••••'}
            </p>
            <div className="flex justify-between items-end">
              <div>
                <p className="text-[10px] text-white/60">VALIDADE</p>
                <p className="text-sm">{card.expiry_date || '••/••'}</p>
              </div>
              <p className="text-sm font-bold uppercase">{card.brand}</p>
            </div>
            {card.card_type === 'virtual' && (
              <Badge className="absolute top-3 right-14 bg-white/20 text-white border-0 text-[10px]">Temporário</Badge>
            )}
          </Card>
        ))}
        {cards.length === 0 && (
          <Card className="p-8 text-center col-span-full">
            <CreditCard className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">Nenhum cartão cadastrado</p>
          </Card>
        )}
      </div>

      {/* Recent card transactions */}
      {cardTransactions.length > 0 && (
        <Card className="p-5">
          <h3 className="font-semibold mb-4">Últimas compras no cartão</h3>
          <div className="space-y-2">
            {cardTransactions.map(tx => (
              <div key={tx.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50">
                <div>
                  <p className="text-sm font-medium">{tx.description}</p>
                  <p className="text-xs text-muted-foreground">{tx.category}</p>
                </div>
                <p className="text-sm font-semibold">R$ {tx.amount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}