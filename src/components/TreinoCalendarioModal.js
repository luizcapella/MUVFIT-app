import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Modal } from 'react-native';
import { supabase } from '../../supabaseClient';

export default function TreinoCalendarioModal({ isOpen, onClose, userId, dadosSupabase = [] }) {
  const dataSistema = new Date();
  const [mesVisivel, setMesVisivel] = useState(dataSistema.getMonth()); // 0 = Jan, 11 = Dez
  const [anoVisivel, setAnoVisivel] = useState(dataSistema.getFullYear());
  const [treinosCarregados, setTreinosCarregados] = useState([]);
  const [diaSelecionado, setDiaSelecionado] = useState(null); // { dataStr, treinos: [] }

  // Busca automaticamente os treinos aprovados do atleta ao abrir o calendário
  useEffect(() => {
    if (!isOpen) {
      setDiaSelecionado(null);
      return;
    }

    const buscarTreinosAprovados = async () => {
      if (!userId) {
        setTreinosCarregados(Array.isArray(dadosSupabase) ? dadosSupabase : []);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('pending_workouts')
          .select('*');

        if (error || !Array.isArray(data)) return;

        const filtrados = data.filter((w) => {
          const sameUser = String(w.user_id || w.athlete_id || '') === String(userId);
          const isApproved = String(w.status || '').toLowerCase() === 'approved';
          return sameUser && isApproved;
        });

        setTreinosCarregados(filtrados);
      } catch (err) {
        console.log('Erro ao carregar treinos do calendário:', err);
      }
    };

    buscarTreinosAprovados();
  }, [isOpen, userId]);

  if (!isOpen) return null;

  const nomesMeses = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const diasSemanaLabel = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const primeiroDiaDoMes = new Date(anoVisivel, mesVisivel, 1).getDay();
  const totalDiasNoMes = new Date(anoVisivel, mesVisivel + 1, 0).getDate();

  const navegarParaMesAnterior = () => {
    setDiaSelecionado(null);
    if (mesVisivel === 0) {
      setMesVisivel(11);
      setAnoVisivel(anoVisivel - 1);
    } else {
      setMesVisivel(mesVisivel - 1);
    }
  };

  const navegarParaProximoMes = () => {
    setDiaSelecionado(null);
    if (mesVisivel === 11) {
      setMesVisivel(0);
      setAnoVisivel(anoVisivel + 1);
    } else {
      setMesVisivel(mesVisivel + 1);
    }
  };

  const blocosGradeCalendario = [];
  for (let i = 0; i < primeiroDiaDoMes; i++) {
    blocosGradeCalendario.push({ id: `vazio-${i}`, diaNum: null });
  }
  for (let d = 1; d <= totalDiasNoMes; d++) {
    blocosGradeCalendario.push({ id: `dia-${d}`, diaNum: d });
  }

  const obterTreinosDoDia = (diaNum) => {
    if (!diaNum) return [];
    const diaFormatado = String(diaNum).padStart(2, '0');
    const mesFormatado = String(mesVisivel + 1).padStart(2, '0');
    const dataChaveStr = `${anoVisivel}-${mesFormatado}-${diaFormatado}`;

    return treinosCarregados.filter((t) => {
      const rawDate = String(t.workout_date || t.date || t.created_at || '');
      return rawDate.slice(0, 10) === dataChaveStr;
    });
  };

  const totalDiasTreinadosNoMes = blocosGradeCalendario.filter(
    (b) => b.diaNum && obterTreinosDoDia(b.diaNum).length > 0
  ).length;

  const formatarDataBR = (isoStr) => {
    const [ano, mes, dia] = String(isoStr).split('-');
    return `${dia}/${mes}/${ano}`;
  };

  return (
    <Modal transparent={true} visible={isOpen} onRequestClose={onClose} animationType="fade">
      <View style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.7)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 16, width: '100%', maxWidth: 390, maxHeight: '90%', padding: 16, shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 20 }}>
          
          {/* CABEÇALHO DO CALENDÁRIO */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1E3A8A', padding: 12, borderRadius: 8, marginBottom: 14 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF' }}>📆 Calendário de Consistência</Text>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: '#FFFFFF' }}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* CONTROLE CONTRA-SETA DE NAVEGAÇÃO DE MESES */}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingHorizontal: 4 }}>
              <TouchableOpacity onPress={navegarParaMesAnterior} style={{ backgroundColor: '#F1F5F9', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: '#CBD5E1' }}>
                <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#334155' }}>◀ Voltar</Text>
              </TouchableOpacity>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#1E3A8A' }}>
                {nomesMeses[mesVisivel]} de {anoVisivel}
              </Text>
              <TouchableOpacity onPress={navegarParaProximoMes} style={{ backgroundColor: '#F1F5F9', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, borderWidth: 1, borderColor: '#CBD5E1' }}>
                <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#334155' }}>Avançar ▶</Text>
              </TouchableOpacity>
            </View>

            {/* MATRIZ DE DIAS DA SEMANA (DOM A SÁB) */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }}>
              {diasSemanaLabel.map((lbl) => (
                <View key={`lbl-${lbl}`} style={{ width: '14.28%', alignItems: 'center', paddingVertical: 4 }}>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: '#64748B' }}>{lbl}</Text>
                </View>
              ))}
            </View>

            {/* MATRIZ DINÂMICA DE DIAS DO MÊS */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 6, marginBottom: 14 }}>
              {blocosGradeCalendario.map((bloco, idx) => {
                const treinosDia = bloco.diaNum ? obterTreinosDoDia(bloco.diaNum) : [];
                const temTreino = treinosDia.length > 0;
                const diaFormatado = bloco.diaNum ? String(bloco.diaNum).padStart(2, '0') : '';
                const mesFormatado = String(mesVisivel + 1).padStart(2, '0');
                const dataChaveStr = bloco.diaNum ? `${anoVisivel}-${mesFormatado}-${diaFormatado}` : '';
                const estaSelecionado = diaSelecionado?.dataStr === dataChaveStr;

                let bgDia = '#F8FAFC';
                let corTexto = '#475569';
                let bordaDia = '#E2E8F0';

                if (temTreino) {
                  bgDia = estaSelecionado ? '#FEF08A' : '#DCFCE7';
                  corTexto = '#15803D';
                  bordaDia = estaSelecionado ? '#EAB308' : '#86EFAC';
                }

                return (
                  <View key={`dia-box-${idx}`} style={{ width: '14.28%', aspectRatio: 1, padding: 3, justifyContent: 'center', alignItems: 'center' }}>
                    {bloco.diaNum ? (
                      temTreino ? (
                        <TouchableOpacity
                          onPress={() => setDiaSelecionado({ dataStr: dataChaveStr, treinos: treinosDia })}
                          style={{ width: '100%', height: '100%', backgroundColor: bgDia, borderRadius: 8, borderWidth: estaSelecionado ? 2 : 1, borderColor: bordaDia, justifyContent: 'center', alignItems: 'center' }}
                        >
                          <Text style={{ fontSize: 11, fontWeight: '800', color: corTexto, lineHeight: 13 }}>{bloco.diaNum}</Text>
                          <Text style={{ fontSize: 10, lineHeight: 12 }}>⭐</Text>
                        </TouchableOpacity>
                      ) : (
                        <View style={{ width: '100%', height: '100%', backgroundColor: bgDia, borderRadius: 8, borderWidth: 1, borderColor: bordaDia, justifyContent: 'center', alignItems: 'center' }}>
                          <Text style={{ fontSize: 12, fontWeight: '700', color: corTexto }}>{bloco.diaNum}</Text>
                        </View>
                      )
                    ) : (
                      <View style={{ width: '100%', height: '100%' }} />
                    )}
                  </View>
                );
              })}
            </View>

            {/* DETALHES DOS TREINOS DO DIA SELECIONADO */}
            {diaSelecionado && (
              <View style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 10, padding: 12, marginBottom: 14 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: '#1E3A8A' }}>
                    ⭐ Treinos em {formatarDataBR(diaSelecionado.dataStr)}
                  </Text>
                  <TouchableOpacity onPress={() => setDiaSelecionado(null)}>
                    <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#64748B' }}>Fechar ✕</Text>
                  </TouchableOpacity>
                </View>

                {diaSelecionado.treinos.map((t, i) => (
                  <View key={t.id || i} style={{ backgroundColor: '#FFFFFF', borderRadius: 8, padding: 10, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 6 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                      {t.activity || 'Treino Registrado'}
                    </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                      {t.points_computed != null && (
                        <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#F97316' }}>
                          🏆 {t.points_computed} pts
                        </Text>
                      )}
                      {Number(t.km_distance) > 0 && (
                        <Text style={{ fontSize: 12, color: '#475569' }}>
                          {String(t.activity || '').includes('Passos Diários')
                            ? `🚶 ${t.km_distance} passos`
                            : `🏃 ${t.km_distance} km`}
                        </Text>
                      )}
                      {Number(t.duration_minutes) > 0 && (
                        <Text style={{ fontSize: 12, color: '#475569' }}>
                          ⏱️ {t.duration_minutes} min
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* RESUMO DE ACUMULADOS DO MÊS VIGENTE */}
            <View style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', padding: 8, borderRadius: 8, flexDirection: 'row', justifyContent: 'space-around' }}>
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 10, fontWeight: 'bold', color: '#64748B' }}>Dias com Treino</Text>
                <Text style={{ fontSize: 15, fontWeight: '800', color: '#16A34A' }}>{totalDiasTreinadosNoMes} dias</Text>
              </View>
              <View style={{ width: 1, backgroundColor: '#E2E8F0' }} />
              <View style={{ alignItems: 'center' }}>
                <Text style={{ fontSize: 10, fontWeight: 'bold', color: '#64748B' }}>Frequência Geral</Text>
                <Text style={{ fontSize: 15, fontWeight: '800', color: '#1E3A8A' }}>
                  {totalDiasNoMes > 0 ? Math.round((totalDiasTreinadosNoMes / totalDiasNoMes) * 100) : 0}%
                </Text>
              </View>
            </View>
          </ScrollView>

        </View>
      </View>
    </Modal>
  );
}
