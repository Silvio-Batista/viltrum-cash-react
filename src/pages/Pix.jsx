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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { QrCode, Send, ArrowDownLeft, ArrowUpRight, Shield, Clock, CheckCircle2, AlertTriangle, Copy } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';

export default function Pix() {
  const [sendOpen, setSendOpen] = useState(false);
  const [pixKey, setPixKey] = useState('');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [qrValue, setQrValue] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const queryClient = useQueryClient();

  const { data: transactions = [] } = useQuery({
    queryKey: ['pix-transactions'],
    queryFn: () => base44.entities.Transaction.list('-created_date', 100),
  });

  const pixTransactions = transactions.filter(t => ['pix_sent', 'pix_received'].includes(t.type));
  const sent = pixTransactions.filter(t => t.type === 'pix_sent');
  const received = pixTransactions.filter(t => t.type === 'pix_received');

  const createPixMutation = useMutation({
    mutationFn: (data) => base44.entities.Transaction.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pix-transactions'] });
      setSendOpen(false);
      setPixKey(''); setAmount(''); setDescription('');
      toast.success('Pix enviado com sucesso!');
    }
  });

  const handleSendPix = () => {
    if (!pixKey || !amount) return toast.error('Preencha todos os campos');
    createPixMutation.mutate({
      type: 'pix_sent',
      amount: parseFloat(amount),
      description: description || `Pix para ${pixKey}`,
      recipient_key: pixKey,
      recipient_name: pixKey,
      status: 'completed',
      date: new Date().toISOString(),
      category: 'outros'
    });
  };

  const generateQR = () => {
    if (!qrValue || parseFloat(qrValue) <= 0) return toast.error('Informe um valor válido');
    const pixPayload = `00020126330014BR.GOV.BCB.PIX0111viltrumcash52040000530398654${String(parseFloat(qrValue).toFixed(2)).length.toString().padStart(2,'0')}${parseFloat(qrValue).toFixed(2)}5802BR5913ViltrumCash6009SAO PAULO62070503***6304`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(pixPayload)}`;
    setQrCodeUrl(qrUrl);
    toast.success(`QR Code gerado para R$ ${parseFloat(qrValue).toFixed(2)}`);
  };

  const totalSent = sent.reduce((s, t) => s + (t.amount || 0), 0);
  const totalReceived = received.reduce((s, t) => s + (t.amount || 0), 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Pix" 
        description="Envie e receba pagamentos instantâneos"
        actions={
          <Dialog open={sendOpen} onOpenChange={setSendOpen}>
            <DialogTrigger asChild>
              <Button><Send className="w-4 h-4 mr-2" />Enviar Pix</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Enviar Pix</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <Label>Chave Pix</Label>
                  <Input placeholder="CPF, e-mail, telefone ou chave" value={pixKey} onChange={e => setPixKey(e.target.value)} />
                </div>
                <div>
                  <Label>Valor</Label>
                  <Input type="number" placeholder="0,00" value={amount} onChange={e => setAmount(e.target.value)} />
                </div>
                <div>
                  <Label>Descrição (opcional)</Label>
                  <Input placeholder="Ex: Aluguel" value={description} onChange={e => setDescription(e.target.value)} />
                </div>
                <Button className="w-full" onClick={handleSendPix} disabled={createPixMutation.isPending}>
                  {createPixMutation.isPending ? 'Enviando...' : 'Confirmar Pix'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <QrCode className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Transações</p>
              <p className="text-xl font-bold">{pixTransactions.length}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
              <ArrowDownLeft className="w-5 h-5 text-accent" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Recebido</p>
              <p className="text-xl font-bold text-accent">R$ {totalReceived.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Total Enviado</p>
              <p className="text-xl font-bold">R$ {totalSent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* QR Code Generator */}
      <Card className="p-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <QrCode className="w-5 h-5 text-primary" /> Gerar QR Code para Recebimento
        </h3>
        <div className="flex flex-col sm:flex-row gap-4 items-start">
          <Input 
            type="number" 
            placeholder="Valor (R$)" 
            value={qrValue} 
            onChange={e => { setQrValue(e.target.value); setQrCodeUrl(''); }}
            className="max-w-xs"
          />
          <Button onClick={generateQR}>Gerar QR Code</Button>
        </div>
        {qrCodeUrl && (
          <div className="mt-6 flex flex-col items-center gap-3 p-6 bg-muted/30 rounded-xl border border-border max-w-xs">
            <p className="text-sm text-muted-foreground font-medium">Escaneie para pagar via Pix</p>
            <div className="bg-white p-3 rounded-xl shadow">
              <img src={qrCodeUrl} alt="QR Code Pix" className="w-48 h-48" />
            </div>
            <p className="text-lg font-bold text-accent">R$ {parseFloat(qrValue).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
            <Button variant="outline" size="sm" onClick={() => { setQrCodeUrl(''); setQrValue(''); }}>
              Gerar Novo
            </Button>
          </div>
        )}
      </Card>

      {/* Transaction tabs */}
      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">Todos ({pixTransactions.length})</TabsTrigger>
          <TabsTrigger value="sent">Enviados ({sent.length})</TabsTrigger>
          <TabsTrigger value="received">Recebidos ({received.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <TransactionList transactions={pixTransactions} />
        </TabsContent>
        <TabsContent value="sent">
          <TransactionList transactions={sent} />
        </TabsContent>
        <TabsContent value="received">
          <TransactionList transactions={received} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function TransactionList({ transactions }) {
  if (transactions.length === 0) {
    return (
      <Card className="p-8 text-center">
        <QrCode className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
        <p className="text-muted-foreground">Nenhuma transação Pix encontrada</p>
      </Card>
    );
  }

  return (
    <Card className="divide-y divide-border">
      {transactions.map(tx => (
        <div key={tx.id} className="flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tx.type === 'pix_received' ? 'bg-accent/10' : 'bg-destructive/10'}`}>
            {tx.type === 'pix_received' ? <ArrowDownLeft className="w-4 h-4 text-accent" /> : <ArrowUpRight className="w-4 h-4 text-destructive" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{tx.description}</p>
            <p className="text-xs text-muted-foreground">
              {tx.date ? format(new Date(tx.date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : '—'}
              {tx.recipient_key && ` • ${tx.recipient_key}`}
            </p>
          </div>
          <div className="text-right">
            <p className={`text-sm font-semibold ${tx.type === 'pix_received' ? 'text-accent' : ''}`}>
              {tx.type === 'pix_received' ? '+' : '-'} R$ {tx.amount?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
            <Badge variant="outline" className="text-[10px]">
              {tx.status === 'completed' ? <CheckCircle2 className="w-3 h-3 mr-1 text-accent" /> : <Clock className="w-3 h-3 mr-1" />}
              {tx.status === 'completed' ? 'Confirmado' : 'Pendente'}
            </Badge>
          </div>
        </div>
      ))}
    </Card>
  );
}