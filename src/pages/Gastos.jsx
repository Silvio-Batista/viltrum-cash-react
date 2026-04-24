import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '../components/shared/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { GraduationCap, Trophy, Star, CheckCircle2, Play, Lock, BookOpen, Target, Zap } from 'lucide-react';
import { toast } from 'sonner';

const lessons = {
  basico: [
    { id: 'b1', title: 'O que é orçamento pessoal?', duration: '3 min', points: 10 },
    { id: 'b2', title: 'Como controlar seus gastos', duration: '5 min', points: 15 },
    { id: 'b3', title: 'Diferença entre gastos fixos e variáveis', duration: '4 min', points: 10 },
    { id: 'b4', title: 'Criando sua primeira reserva', duration: '5 min', points: 20 },
    { id: 'b5', title: 'Entendendo juros compostos', duration: '6 min', points: 25 },
  ],
  intermediario: [
    { id: 'i1', title: 'Planejamento financeiro mensal', duration: '7 min', points: 20 },
    { id: 'i2', title: 'Como sair das dívidas', duration: '8 min', points: 25 },
    { id: 'i3', title: 'Investimentos para iniciantes', duration: '10 min', points: 30 },
    { id: 'i4', title: 'Cartão de crédito: aliado ou vilão?', duration: '5 min', points: 15 },
    { id: 'i5', title: 'Simulador de dívidas na prática', duration: '8 min', points: 30 },
  ],
  avancado: [
    { id: 'a1', title: 'Diversificação de investimentos', duration: '10 min', points: 35 },
    { id: 'a2', title: 'Renda passiva: conceitos e estratégias', duration: '12 min', points: 40 },
    { id: 'a3', title: 'Planejamento para aposentadoria', duration: '10 min', points: 35 },
    { id: 'a4', title: 'Análise de risco financeiro', duration: '8 min', points: 30 },
  ],
};

const challenges = [
  { id: 'c1', title: '7 dias sem gastar com delivery', reward: 50, description: 'Cozinhe em casa por 7 dias seguidos' },
  { id: 'c2', title: 'Anote todos os gastos da semana', reward: 30, description: 'Registre cada centavo gasto' },
  { id: 'c3', title: 'Economize R$ 100 esta semana', reward: 100, description: 'Guarde R$ 100 além do habitual' },
  { id: 'c4', title: 'Cancele uma assinatura inútil', reward: 40, description: 'Identifique e cancele um serviço desnecessário' },
];

export default function Educacao() {
  const queryClient = useQueryClient();

  const { data: progress = [] } = useQuery({
    queryKey: ['education-progress'],
    queryFn: () => base44.entities.EducationProgress.list('-created_date', 100),
  });

  const completeMutation = useMutation({
    mutationFn: (data) => base44.entities.EducationProgress.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['education-progress'] });
      toast.success('Aula concluída! Pontos adicionados.');
    }
  });

  const completedIds = progress.filter(p => p.completed).map(p => p.lesson_id);
  const totalPoints = progress.reduce((s, p) => s + (p.points_earned || 0), 0);

  const allLessons = [...lessons.basico, ...lessons.intermediario, ...lessons.avancado];
  const totalLessons = allLessons.length;
  const completedCount = completedIds.length;
  const progressPct = totalLessons > 0 ? (completedCount / totalLessons * 100) : 0;

  const completeLesson = (lesson, track) => {
    if (completedIds.includes(lesson.id)) return;
    completeMutation.mutate({
      lesson_id: lesson.id,
      lesson_title: lesson.title,
      track,
      completed: true,
      score: 100,
      points_earned: lesson.points,
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <PageHeader 
        title="Educação Financeira"
        description="Aprenda e ganhe recompensas"
      />

      {/* Progress overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 bg-gradient-to-br from-primary/5 to-primary/10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Trophy className="w-6 h-6 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Pontos acumulados</p>
              <p className="text-2xl font-bold">{totalPoints}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-accent" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Aulas concluídas</p>
              <p className="text-2xl font-bold">{completedCount}/{totalLessons}</p>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-muted-foreground mb-2">Progresso geral</p>
          <Progress value={progressPct} className="h-3 mb-1" />
          <p className="text-xs text-muted-foreground">{progressPct.toFixed(0)}% concluído</p>
        </Card>
      </div>

      {/* Lessons */}
      <Tabs defaultValue="basico">
        <TabsList>
          <TabsTrigger value="basico">Básico</TabsTrigger>
          <TabsTrigger value="intermediario">Intermediário</TabsTrigger>
          <TabsTrigger value="avancado">Avançado</TabsTrigger>
        </TabsList>

        {Object.entries(lessons).map(([track, trackLessons]) => (
          <TabsContent key={track} value={track}>
            <div className="space-y-3">
              {trackLessons.map((lesson, idx) => {
                const isCompleted = completedIds.includes(lesson.id);
                return (
                  <Card key={lesson.id} className="flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isCompleted ? 'bg-accent/10' : 'bg-primary/10'}`}>
                      {isCompleted ? <CheckCircle2 className="w-5 h-5 text-accent" /> : <Play className="w-5 h-5 text-primary" />}
                    </div>
                    <div className="flex-1">
                      <p className={`text-sm font-medium ${isCompleted ? 'line-through text-muted-foreground' : ''}`}>{lesson.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground">{lesson.duration}</span>
                        <Badge variant="secondary" className="text-[10px]">
                          <Star className="w-3 h-3 mr-0.5 text-chart-3" />{lesson.points} pts
                        </Badge>
                      </div>
                    </div>
                    {!isCompleted ? (
                      <Button size="sm" onClick={() => completeLesson(lesson, track)}>
                        Concluir
                      </Button>
                    ) : (
                      <Badge className="bg-accent/10 text-accent border-0">Concluída</Badge>
                    )}
                  </Card>
                );
              })}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Challenges */}
      <Card className="p-5">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Zap className="w-5 h-5 text-chart-3" /> Desafios de Economia
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {challenges.map(ch => (
            <div key={ch.id} className="p-4 rounded-xl border border-border hover:border-primary/30 transition-colors">
              <div className="flex items-start justify-between mb-2">
                <p className="text-sm font-semibold">{ch.title}</p>
                <Badge variant="secondary" className="text-[10px] bg-chart-3/10 text-chart-3">
                  <Star className="w-3 h-3 mr-0.5" />{ch.reward} pts
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">{ch.description}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Tips */}
      <Card className="p-5 bg-chart-3/5 border-chart-3/20">
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-chart-3" /> Dica do dia
        </h3>
        <p className="text-sm text-muted-foreground">
          A regra 50-30-20 sugere dividir sua renda em: 50% para necessidades, 30% para desejos e 20% para poupança e investimentos. 
          Comece aplicando essa regra hoje mesmo!
        </p>
      </Card>
    </div>
  );
}