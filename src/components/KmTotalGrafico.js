import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { supabase } from '../../supabaseClient';

export default function KmTotalGrafico({
  isOpen,
  onClose,
  userId,
  challenges = [],
  dadosSupabase = [],
  temporadasLiga = []
}) {
  const dataAtual = new Date();
  const anoAtual = dataAtual.getFullYear();

  const [tipoFiltroAtivo, setTipoFiltroAtivo] = useState('meses');
  const [ligaSelecionada, setLigaSelecionada] = useState('all');
  const [atividadeSelecionada, setAtividadeSelecionada] = useState('Todos');

  const [anoSelecionado, setAnoSelecionado] = useState(String(anoAtual));
  const [mesDe, setMesDe] = useState(String(dataAtual.getMonth() + 1));
  const [mesAte, setMesAte] = useState(String(dataAtual.getMonth() + 1));

  const [temporadaSelecionada, setTemporadaSelecionada] = useState('atual');
  const [treinosCarregados, setTreinosCarregados] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [ligasUsuario, setLigasUsuario] = useState([]);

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
        console.log('Erro ao carregar KM do atleta:', err);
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

  const totalTemporadas = temporadasLiga.length > 0 ? temporadasLiga.length : 3;
  const opcoesTemporadas = [];
  for (let i = 1; i <= totalTemporadas; i++) {
    if (i === totalTemporadas) {
      opcoesTemporadas.push({ valor: 'atual', label: `🏆 Temporada Atual (${i}ª Temporada)` });
    } else {
      opcoesTemporadas.push({ valor: `temp-${i}`, label: `📜 ${i}ª Temporada (Histórico)` });
    }
  }

  // Filtragem dos treinos aprovados (ignorando Passos Diários)
  const treinosFiltrados = treinosCarregados.filter((t) => {
    const activity = String(t.activity || '');
    const km = parseFloat(t.km_distance) || 0;
    if (!activity || km <= 0 || activity.includes('Passos Diários')) return false;

    const leagueId = String(t.challenge_id || t.league_id || '');
    if (ligaSelecionada !== 'all' && leagueId !== String(ligaSelecionada)) return false;

    if (atividadeSelecionada !== 'Todos' && !activity.includes(atividadeSelecionada)) return false;

    const eKmValido = activity.includes('Corrida') || activity.includes('Caminhada') || activity.includes('Bike');
    if (!eKmValido) return false;

    const rawDate = String(t.workout_date || t.date || t.created_at || '').slice(0, 10);
    if (!rawDate) return false;
    const [anoTreino, mesTreino] = rawDate.split('-');
    if (anoTreino !== anoSelecionado) return false;
    const mTreino = parseInt(mesTreino, 10);
    return mTreino >= parseInt(mesDe, 10) && mTreino <= parseInt(mesAte, 10);
  });

  const totalKmGeral = treinosFiltrados.reduce((acc, t) => acc + (parseFloat(t.km_distance) || 0), 0);

  const dadosSemanas = [
    { label: 'Sem. 1', corrida: 0, caminhada: 0, bike: 0 },
    { label: 'Sem. 2', corrida: 0, caminhada: 0, bike: 0 },
    { label: 'Sem. 3', corrida: 0, caminhada: 0, bike: 0 },
    { label: 'Sem. 4', corrida: 0, caminhada: 0, bike: 0 },
  ];

  treinosFiltrados.forEach((t) => {
    const rawDate = String(t.workout_date || t.date || t.created_at || '').slice(0, 10);
    const parts = rawDate.split('-');
    const diaTreino = parts.length === 3 ? parseInt(parts[2], 10) : 1;
    let indexSemana = Math.floor((diaTreino - 1) / 7);
    if (indexSemana > 3) indexSemana = 3;
    if (indexSemana < 0) indexSemana = 0;

    const km = parseFloat(t.km_distance) || 0;
    const activity = String(t.activity || '');
    if (activity.includes('Corrida')) dadosSemanas[indexSemana].corrida += km;
    if (activity.includes('Caminhada')) dadosSemanas[indexSemana].caminhada += km;
    if (activity.includes('Bike')) dadosSemanas[indexSemana].bike += km;
  });

  const obterMaiorKm = () => {
    let maior = 1;
    dadosSemanas.forEach((s) => {
      if (s.corrida > maior) maior = s.corrida;
      if (s.caminhada > maior) maior = s.caminhada;
      if (s.bike > maior) maior = s.bike;
    });
    return maior;
  };
  const tetoMaximoKm = obterMaiorKm();

  return (
    <Modal transparent={true} visible={isOpen} onRequestClose={onClose} animationType="fade">
      <View style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.7)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 16, width: '100%', maxWidth: 420, maxHeight: '92%', padding: 16, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 20 }}>
          
          {/* CABEÇALHO */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F97316', padding: 12, borderRadius: 8, marginBottom: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>🏃 Distância Percorrida (KM)</Text>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#FFFFFF' }}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* SELETOR DE ATIVIDADE INDIVIDUALIZADA */}
            <View style={{ borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 4, marginBottom: 10, backgroundColor: '#FFFFFF' }}>
              <select
                value={atividadeSelecionada}
                onChange={(e) => setAtividadeSelecionada(e.target.value)}
                style={{ width: '100%', border: 'none', backgroundColor: 'transparent', fontSize: '13px', fontWeight: '700', color: '#1E3A8A', outline: 'none', cursor: 'pointer' }}
              >
                <option value="Todos">👥 Filtrar Atividade: Todos</option>
                <option value="Corrida">🏃 Somente Corrida</option>
                <option value="Caminhada">🚶 Somente Caminhada</option>
                <option value="Bike">🚴 Somente Bike</option>
              </select>
            </View>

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
                  {NOMES_MESES_COMPLETOS.map((nome, i) => <option key={`km-de-${i}`} value={String(i + 1)}>De: {nome}</option>)}
                </select>
                <select disabled={tipoFiltroAtivo !== 'meses'} value={mesAte} onChange={(e) => { if (parseInt(e.target.value, 10) >= parseInt(mesDe, 10)) setMesAte(e.target.value); }} style={{ flex: 1.2, height: '28px', borderRadius: '4px', border: '1px solid #CBD5E1', fontSize: '11px', fontWeight: '600', color: '#334155', backgroundColor: tipoFiltroAtivo === 'meses' ? '#FFFFFF' : '#F1F5F9', outline: 'none' }}>
                  {NOMES_MESES_COMPLETOS.map((nome, i) => <option key={`km-ate-${i}`} value={String(i + 1)} disabled={i + 1 < parseInt(mesDe, 10)}>Até: {nome}</option>)}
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

            {/* INDICADOR RESUMO ACUMULADO */}
            <View style={{ backgroundColor: '#FFF7ED', borderWidth: 1, borderColor: '#FFEDD5', padding: 6, borderRadius: 6, alignItems: 'center', marginBottom: 14 }}>
              <Text style={{ fontSize: 18, color: '#EA580C', fontWeight: '800' }}>
                {carregando ? 'Calculando...' : `${totalKmGeral.toFixed(1)} KM`}
              </Text>
            </View>

            {/* GRÁFICO DE COLUNAS PARALELAS */}
            <View style={{ height: 120, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', borderBottomWidth: 2, borderBottomColor: '#64748B', paddingBottom: 2, marginBottom: 14 }}>
              {dadosSemanas.map((semana, idx) => (
                <View key={`sem-${idx}`} style={{ alignItems: 'center', width: '22%', height: '100%', justifyContent: 'flex-end' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: '85%', width: '100%', justifyContent: 'center' }}>
                    {(atividadeSelecionada === 'Todos' || atividadeSelecionada === 'Corrida') && (
                      <View style={{ width: 6, height: `${semana.corrida > 0 ? (semana.corrida / tetoMaximoKm) * 100 : 4}%`, backgroundColor: '#EF4444', borderRadius: 2 }} />
                    )}
                    {(atividadeSelecionada === 'Todos' || atividadeSelecionada === 'Caminhada') && (
                      <View style={{ width: 6, height: `${semana.caminhada > 0 ? (semana.caminhada / tetoMaximoKm) * 100 : 4}%`, backgroundColor: '#F97316', borderRadius: 2 }} />
                    )}
                    {(atividadeSelecionada === 'Todos' || atividadeSelecionada === 'Bike') && (
                      <View style={{ width: 6, height: `${semana.bike > 0 ? (semana.bike / tetoMaximoKm) * 100 : 4}%`, backgroundColor: '#A855F7', borderRadius: 2 }} />
                    )}
                  </View>
                  <Text style={{ fontSize: 10, color: '#64748B', fontWeight: '700', marginTop: 4 }}>{semana.label}</Text>
                </View>
              ))}
            </View>

            {/* CAPTION COMPACTA */}
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 8, height: 8, backgroundColor: '#EF4444', borderRadius: 2, marginRight: 4 }} /><Text style={{ fontSize: 10, fontWeight: '700', color: '#475569' }}>Corrida</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 8, height: 8, backgroundColor: '#F97316', borderRadius: 2, marginRight: 4 }} /><Text style={{ fontSize: 10, fontWeight: '700', color: '#475569' }}>Caminhada</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}><View style={{ width: 8, height: 8, backgroundColor: '#A855F7', borderRadius: 2, marginRight: 4 }} /><Text style={{ fontSize: 10, fontWeight: '700', color: '#475569' }}>Bike</Text></View>
            </View>
          </ScrollView>

        </View>
      </View>
    </Modal>
  );
}
