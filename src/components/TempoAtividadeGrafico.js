import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { supabase } from '../../supabaseClient';

export default function TempoAtividadeGrafico({
  isOpen,
  onClose,
  userId,
  challenges = [],
  dadosSupabase = [],
  temporadasLiga = []
}) {
  const dataAtual = new Date();
  const anoAtual = dataAtual.getFullYear();
  const [carregando, setCarregando] = useState(false);
  const [ligasUsuario, setLigasUsuario] = useState([]);
  const [tipoFiltroAtivo, setTipoFiltroAtivo] = useState('meses');
  const [ligaSelecionada, setLigaSelecionada] = useState('all');

  const [anoSelecionado, setAnoSelecionado] = useState(String(anoAtual));
  const [mesDe, setMesDe] = useState(String(dataAtual.getMonth() + 1));
  const [mesAte, setMesAte] = useState(String(dataAtual.getMonth() + 1));

  const [temporadaSelecionada, setTemporadaSelecionada] = useState('atual');
  const [treinosCarregados, setTreinosCarregados] = useState([]);
  const [carregando, setCarregando] = useState(false);

  const totalTemporadasRegistradas = temporadasLiga.length > 0 ? temporadasLiga.length : 3;

  // Busca os treinos aprovados do atleta no Supabase ao abrir o modal
  useEffect(() => {
    if (!isOpen) return;

    const buscarTreinos = async () => {
      if (!userId) {
        setTreinosCarregados(Array.isArray(dadosSupabase) ? dadosSupabase : []);
        return;
      }

      setCarregando(true);
      try {
        const { data, error } = await supabase
          .from('pending_workouts')
          .select('*');

        if (!error && Array.isArray(data)) {
          const filtrados = data.filter((w) => {
            const sameUser = String(w.user_id || w.athlete_id || '') === String(userId);
            const isApproved = String(w.status || '').toLowerCase() === 'approved';
            return sameUser && isApproved;
          });
          setTreinosCarregados(filtrados);
        }
      } catch (err) {
        console.log('Erro ao carregar tempo em atividade do atleta:', err);
      } finally {
        setCarregando(false);
      }
    };

    buscarTreinos();
  }, [isOpen, userId]);
// Busca as ligas em que o atleta participa (league_memberships + challenges)
  useEffect(() => {
    if (!isOpen) return;

    const carregarLigasDoUsuario = async () => {
      if (!userId) {
        setLigasUsuario(Array.isArray(challenges) ? challenges : []);
        return;
      }

      try {
        const [{ data: memberships }, { data: allChallenges }] = await Promise.all([
          supabase.from('league_memberships').select('league_id').eq('user_id', userId),
          supabase.from('challenges').select('id, title')
        ]);

        const baseLigas =
          Array.isArray(allChallenges) && allChallenges.length > 0
            ? allChallenges
            : Array.isArray(challenges)
            ? challenges
            : [];

        if (Array.isArray(memberships) && memberships.length > 0) {
          const ids = new Set(memberships.map((m) => String(m.league_id)));
          const filtradas = baseLigas.filter((c) => ids.has(String(c.id)));
          setLigasUsuario(filtradas.length > 0 ? filtradas : baseLigas);
        } else {
          setLigasUsuario(baseLigas);
        }
      } catch (err) {
        console.log('Erro ao carregar ligas do usuário:', err);
        setLigasUsuario(Array.isArray(challenges) ? challenges : []);
      }
    };

    carregarLigasDoUsuario();
  }, [isOpen, userId, challenges]);
  
  useEffect(() => {
    if (tipoFiltroAtivo === 'temporada') {
      if (temporadaSelecionada === 'atual') {
        setAnoSelecionado(String(anoAtual));
        setMesDe(String(dataAtual.getMonth() + 1));
        setMesAte(String(dataAtual.getMonth() + 1));
      } else if (temporadaSelecionada === 'temp-1') {
        setAnoSelecionado(String(anoAtual));
        setMesDe('1');
        setMesAte('3');
      } else if (temporadaSelecionada === 'temp-2') {
        setAnoSelecionado(String(anoAtual));
        setMesDe('4');
        setMesAte('6');
      }
    }
  }, [temporadaSelecionada, tipoFiltroAtivo, anoAtual]);

  if (!isOpen) return null;

  const NOMES_MESES_COMPLETOS = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  const NOMES_MESES_CURTOS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  const opcoesTemporadas = [];
  for (let i = 1; i <= totalTemporadasRegistradas; i++) {
    if (i === totalTemporadasRegistradas) {
      opcoesTemporadas.push({ valor: 'atual', label: `🏆 Temporada Atual (${i}ª Temporada)` });
    } else {
      opcoesTemporadas.push({ valor: `temp-${i}`, label: `📜 ${i}ª Temporada (Histórico)` });
    }
  }

  const obterMinutos = (t) => parseInt(t.duration_minutes ?? t.duration ?? 0, 10) || 0;

  // Filtragem estrita dos treinos aprovados (ignorando Passos Diários)
  const treinosFiltrados = treinosCarregados.filter((t) => {
    const activity = String(t.activity || '');
    const minutos = obterMinutos(t);
    if (!activity || minutos <= 0 || activity.includes('Passos Diários')) return false;

    const leagueId = String(t.challenge_id || t.league_id || '');
    if (ligaSelecionada !== 'all' && leagueId !== String(ligaSelecionada)) return false;

    const rawDate = String(t.workout_date || t.date || t.created_at || '').slice(0, 10);
    if (!rawDate) return false;
    const [anoTreino, mesTreino] = rawDate.split('-');
    if (anoTreino !== anoSelecionado) return false;
    const mTreino = parseInt(mesTreino, 10);
    return mTreino >= parseInt(mesDe, 10) && mTreino <= parseInt(mesAte, 10);
  });

  const totalMinutosGeral = treinosFiltrados.reduce((acc, t) => acc + obterMinutos(t), 0);
  const horas = Math.floor(totalMinutosGeral / 60);
  const minsRestantes = totalMinutosGeral % 60;
  const resumoFormatado = horas > 0 ? `${totalMinutosGeral} min (${horas}h ${minsRestantes}min)` : `${totalMinutosGeral} min`;

  // Gráfico inteligente: por mês quando há intervalo de vários meses, ou por semanas com datas reais quando é 1 mês só
  const mesInicio = parseInt(mesDe, 10);
  const mesFim = parseInt(mesAte, 10);
  const exibirPorMes = mesFim > mesInicio;

  const cores = ['#3B82F6', '#22C55E', '#EAB308', '#F97316', '#A855F7', '#0D9488'];
  let barrasGrafico = [];

  if (exibirPorMes) {
    for (let m = mesInicio; m <= mesFim; m++) {
      barrasGrafico.push({
        label: NOMES_MESES_CURTOS[m - 1],
        minutos: 0,
        cor: cores[(m - 1) % cores.length],
        mesNum: m
      });
    }
    treinosFiltrados.forEach((t) => {
      const rawDate = String(t.workout_date || t.date || t.created_at || '').slice(0, 10);
      const mesNum = parseInt(rawDate.split('-')[1], 10);
      const barra = barrasGrafico.find((b) => b.mesNum === mesNum);
      if (barra) barra.minutos += obterMinutos(t);
    });
  } else {
    barrasGrafico = [
      { label: '01-07', minutos: 0, cor: '#3B82F6' },
      { label: '08-14', minutos: 0, cor: '#22C55E' },
      { label: '15-21', minutos: 0, cor: '#EAB308' },
      { label: '22-31', minutos: 0, cor: '#EF4444' }
    ];
    treinosFiltrados.forEach((t) => {
      const rawDate = String(t.workout_date || t.date || t.created_at || '').slice(0, 10);
      const dia = parseInt(rawDate.split('-')[2], 10) || 1;
      let idx = Math.floor((dia - 1) / 7);
      if (idx > 3) idx = 3;
      if (idx < 0) idx = 0;
      barrasGrafico[idx].minutos += obterMinutos(t);
    });
  }

  const maiorMinutoDaLista = Math.max(...barrasGrafico.map((b) => b.minutos), 1);

  return (
    <Modal transparent={true} visible={isOpen} onRequestClose={onClose} animationType="fade">
      <View style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.7)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 16, width: '100%', maxWidth: 420, maxHeight: '92%', padding: 16, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 20 }}>
          
          {/* CABEÇALHO */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#2563EB', padding: 12, borderRadius: 8, marginBottom: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>⏱️ Tempo de Atividade</Text>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#FFFFFF' }}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* SELETOR DE LIGA */}
            <View style={{ backgroundColor: '#F8FAFC', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', marginBottom: 10 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#1E3A8A', marginBottom: 4 }}>
                🏅 Liga Selecionada:
              </Text>
              <select
                value={ligaSelecionada}
                onChange={(e) => setLigaSelecionada(e.target.value)}
                style={{ width: '100%', height: '30px', borderRadius: '4px', border: '1px solid #CBD5E1', padding: '0 6px', fontSize: '12px', fontWeight: '700', color: '#F97316', backgroundColor: '#FFFFFF', outline: 'none' }}
              >
                <option value="all">🌐 Todas as Ligas</option>
                {(ligasUsuario || []).map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.title || 'Liga'}
                  </option>
                ))}
              </select>
            </View>

            {/* FILTRO 1: POR MÊS / ANO PERSONALIZADO */}
            <View style={{ backgroundColor: '#F8FAFC', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: tipoFiltroAtivo === 'meses' ? '#F97316' : '#E2E8F0', marginBottom: 10, opacity: tipoFiltroAtivo === 'meses' ? 1 : 0.6 }}>
              <TouchableOpacity onPress={() => setTipoFiltroAtivo('meses')} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#1E3A8A', justifyContent: 'center', alignItems: 'center', marginRight: 8, backgroundColor: '#FFFFFF' }}>
                  {tipoFiltroAtivo === 'meses' && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#F97316' }} />}
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#334155' }}>📆 Filtrar por Mês / Ano Personalizado:</Text>
              </TouchableOpacity>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                <select disabled={tipoFiltroAtivo !== 'meses'} value={anoSelecionado} onChange={(e) => setAnoSelecionado(e.target.value)} style={{ flex: 1, height: '28px', borderRadius: '4px', border: '1px solid #CBD5E1', fontSize: '12px', fontWeight: '700', color: '#334155', backgroundColor: tipoFiltroAtivo === 'meses' ? '#FFFFFF' : '#F1F5F9', outline: 'none' }}>
                  <option value={String(anoAtual)}>{anoAtual}</option>
                  <option value={String(anoAtual - 1)}>{anoAtual - 1}</option>
                </select>
                <select disabled={tipoFiltroAtivo !== 'meses'} value={mesDe} onChange={(e) => setMesDe(e.target.value)} style={{ flex: 1.2, height: '28px', borderRadius: '4px', border: '1px solid #CBD5E1', fontSize: '11px', fontWeight: '600', color: '#334155', backgroundColor: tipoFiltroAtivo === 'meses' ? '#FFFFFF' : '#F1F5F9', outline: 'none' }}>
                  {NOMES_MESES_COMPLETOS.map((nome, i) => <option key={`t-de-${i}`} value={String(i + 1)}>De: {nome}</option>)}
                </select>
                <select disabled={tipoFiltroAtivo !== 'meses'} value={mesAte} onChange={(e) => { if (parseInt(e.target.value, 10) >= parseInt(mesDe, 10)) setMesAte(e.target.value); }} style={{ flex: 1.2, height: '28px', borderRadius: '4px', border: '1px solid #CBD5E1', fontSize: '11px', fontWeight: '600', color: '#334155', backgroundColor: tipoFiltroAtivo === 'meses' ? '#FFFFFF' : '#F1F5F9', outline: 'none' }}>
                  {NOMES_MESES_COMPLETOS.map((nome, i) => <option key={`t-ate-${i}`} value={String(i + 1)} disabled={i + 1 < parseInt(mesDe, 10)}>Até: {nome}</option>)}
                </select>
              </View>
            </View>

            {/* FILTRO 2: POR TEMPORADA DA LIGA */}
            <View style={{ backgroundColor: '#F8FAFC', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: tipoFiltroAtivo === 'temporada' ? '#1E3A8A' : '#E2E8F0', marginBottom: 12, opacity: tipoFiltroAtivo === 'temporada' ? 1 : 0.6 }}>
              <TouchableOpacity onPress={() => setTipoFiltroAtivo('temporada')} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: '#1E3A8A', justifyContent: 'center', alignItems: 'center', marginRight: 8, backgroundColor: '#FFFFFF' }}>
                  {tipoFiltroAtivo === 'temporada' && <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#1E3A8A' }} />}
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: '#334155' }}>🏆 Filtrar por Temporada da Liga:</Text>
              </TouchableOpacity>
              <select disabled={tipoFiltroAtivo !== 'temporada'} value={temporadaSelecionada} onChange={(e) => setTemporadaSelecionada(e.target.value)} style={{ width: '100%', height: '28px', borderRadius: '4px', border: '1px solid #CBD5E1', fontSize: '12px', fontWeight: '700', color: '#1E3A8A', backgroundColor: tipoFiltroAtivo === 'temporada' ? '#FFFFFF' : '#F1F5F9', outline: 'none' }}>
                {opcoesTemporadas.map((opt) => <option key={opt.valor} value={opt.valor}>{opt.label}</option>)}
              </select>
            </View>

            {/* BOX RESUMO EM MINUTOS */}
            <View style={{ backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', padding: 8, borderRadius: 8, alignItems: 'center', marginBottom: 14 }}>
              <Text style={{ fontSize: 14, color: '#1E3A8A', fontWeight: '800' }}>
                {carregando ? 'Calculando...' : `Total: ${resumoFormatado}`}
              </Text>
            </View>

            {/* INTERFACE GRÁFICA */}
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#475569', textAlign: 'center', marginBottom: 6 }}>
              {exibirPorMes ? 'Minutos por Mês' : `Minutos por Período (${NOMES_MESES_COMPLETOS[mesInicio - 1]})`}
            </Text>
            <ScrollView horizontal={true} showsHorizontalScrollIndicator={false}>
              <View style={{ minWidth: 340, height: 130, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', borderBottomWidth: 2, borderBottomColor: '#CBD5E1', paddingBottom: 2, marginBottom: 6, gap: 6 }}>
                {barrasGrafico.map((barra, idx) => {
                  const alturaPercentual = (barra.minutos / maiorMinutoDaLista) * 80;
                  return (
                    <View key={`t-bar-${idx}`} style={{ alignItems: 'center', minWidth: exibirPorMes ? 32 : 60, height: '100%', justifyContent: 'flex-end' }}>
                      {barra.minutos > 0 && (
                        <Text style={{ fontSize: 10, fontWeight: '700', color: '#1E3A8A', marginBottom: 2 }}>
                          {barra.minutos}
                        </Text>
                      )}
                      <View
                        style={{
                          width: exibirPorMes ? 20 : 38,
                          height: `${barra.minutos > 0 ? Math.max(alturaPercentual, 6) : 4}%`,
                          backgroundColor: barra.minutos > 0 ? barra.cor : '#E2E8F0',
                          borderRadius: 4
                        }}
                      />
                      <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '700', marginTop: 4 }}>
                        {barra.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </ScrollView>

        </View>
      </View>
    </Modal>
  );
}
