// src/components/RegrasAtivasPapiro.js
import React from 'react';
import { View, Text, ScrollView } from 'react-native';

export default function RegrasAtivasPapiro({
  selectedActivity,
  enabledActivities,
  baseLigaConfig,
  selectedLeagues = []
}) {
  // Normaliza a lista: usa selectedLeagues se houver; senão cai para o config único (compatibilidade)
  const leaguesToShow =
    Array.isArray(selectedLeagues) && selectedLeagues.length > 0
      ? selectedLeagues
      : [
          {
            id: 'default',
            title: baseLigaConfig?.title || 'Liga Selecionada',
            rules: { base: baseLigaConfig || {} }
          }
        ];

  const getActivityRuleText = (rules, activity) => {
    if (!activity) return '⚠️ Selecione uma atividade abaixo para ver a pontuação.';

    const modalities = rules?.modalidades || rules?.modalities || rules?.activities || {};
    const cleanAct = String(activity).replace(/^[^\wÀ-ú]+/, '').trim();
    const modRule =
      modalities[activity] ||
      modalities[cleanAct] ||
      Object.entries(modalities).find(([k]) =>
        k.toLowerCase().includes(cleanAct.toLowerCase())
      )?.[1];

    if (modRule) {
      const minTime = modRule.tempoMinimo || modRule.minTime || modRule.min_minutes;
      const minKm = modRule.kmMinimo || modRule.minKm || modRule.min_km;
      const pts = modRule.pontos || modRule.points || modRule.pts;
      const mult = modRule.multiplicador || modRule.multiplier;

      if (minTime && pts) return `Mínimo de tempo ${minTime} minutos = ${pts} pontos`;
      if (minKm && pts) return `Mínimo de distância ${minKm} km = ${pts} pontos`;
      if (mult) return `Multiplicador ativo: ${mult}x por passo/unidade`;
      if (pts) return `Pontuação base: ${pts} pontos`;
    }

    if (['Musculação', 'Aeróbico', 'Crossfit'].some(a => cleanAct.includes(a))) {
      return '⏱️ Tempo Mínimo Proporcional Ativo (consulte o Admin da liga para o valor exato).';
    }
    if (['Corrida', 'Caminhada', 'Bike'].some(a => cleanAct.includes(a))) {
      return '📏 Quilometragem / Tempo Mínimo Ativo (consulte o Admin da liga para o valor exato).';
    }
    if (cleanAct.toLowerCase().includes('passos')) {
      return '🔢 Multiplicador de Passos Diários ativo.';
    }

    return `✨ Regra padrão ativa para: ${activity}`;
  };

  const getTiebreakers = (base) => {
    if (Array.isArray(base?.criteriosDesempate) && base.criteriosDesempate.length > 0) {
      return base.criteriosDesempate;
    }
    if (Array.isArray(base?.tiebreakers) && base.tiebreakers.length > 0) {
      return base.tiebreakers;
    }
    return ['Passos Diários', 'Banco de Pontos', 'KM percorrido', 'Tempo de Atividade'];
  };

  return (
    <View
      style={{
        backgroundColor: '#FFF7ED',
        borderWidth: 1,
        borderColor: '#FFEDD5',
        borderRadius: 8,
        padding: 12,
        marginBottom: 16,
        maxHeight: 240, // Trava a altura e ativa a rolagem quando houver várias ligas
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1
      }}
    >
      <ScrollView
        nestedScrollEnabled={true}
        showsVerticalScrollIndicator={true}
      >
        {leaguesToShow.map((liga, idx) => {
          const rules = liga?.rules || {};
          const base = rules?.base || {};

          const tetoDiario = base.tetoDiario ?? base.dailyCap ?? '—';
          const travaUmEnvio =
            base.travaUmEnvioPorDia !== undefined ? base.travaUmEnvioPorDia : true;

          const bonusInqActive =
            base.bonusInquebravelActive !== undefined ? base.bonusInquebravelActive : true;
          const bonusInqPts = base.bonusInquebravel ?? base.inquebravelPts ?? '0';
          const bonusInqDias = base.bonusInquebravelDias ?? base.inquebravelDays ?? 'todos os dias';

          const bonusDespActive =
            base.bonusDespertaActive !== undefined ? base.bonusDespertaActive : true;
          const bonusDespPts = base.bonusDesperta ?? base.despertaPts ?? '0';
          const bonusDespHora = base.bonusDespertaHora ?? base.despertaHour ?? '06h';

          const muralTexto =
            base.muralTexto ||
            base.mural ||
            base.instructions ||
            base.avisoAdmin ||
            '';

          const tiebreakers = getTiebreakers(base);
          const leagueTitle = liga?.title || liga?.name || `Liga ${idx + 1}`;

          return (
            <View
              key={liga?.id || idx}
              style={{
                marginBottom: idx < leaguesToShow.length - 1 ? 14 : 0,
                paddingBottom: idx < leaguesToShow.length - 1 ? 12 : 0,
                borderBottomWidth: idx < leaguesToShow.length - 1 ? 1.5 : 0,
                borderBottomColor: '#FDBA74'
              }}
            >
              {/* TÍTULO DO PAPIRO POR LIGA */}
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#EA580C', marginBottom: 4 }}>
                📜 Regras Ativas da Modalidade: ({leagueTitle})
              </Text>

              {/* 1. MODALIDADE E PONTUAÇÃO */}
              <Text style={{ fontSize: 12, color: '#334155', fontWeight: '700', marginBottom: 2 }}>
                ✨ Regra padrão ativa para: {selectedActivity || 'Nenhuma selecionada'}
              </Text>
              <Text style={{ fontSize: 11, color: '#475569', fontWeight: '600', marginBottom: 6 }}>
                {getActivityRuleText(rules, selectedActivity)}
              </Text>

              {/* 2. BASE DE DADOS E BÔNUS */}
              <Text style={{ fontSize: 11, color: '#1E293B', fontWeight: '700', marginBottom: 2 }}>
                Base de Dados e Bônus:
              </Text>
              <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '600', marginBottom: 2 }}>
                🚫 Limite Diário: Máximo de {tetoDiario} pontos por dia.
              </Text>
              {travaUmEnvio && (
                <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '600', marginBottom: 2 }}>
                  🔒 Envio Diário: Máximo de 1 envio por modalidade por dia.
                </Text>
              )}
              {(bonusInqActive || bonusDespActive) && (
                <Text style={{ fontSize: 11, color: '#EA580C', fontWeight: '600', marginBottom: 6 }}>
                  {bonusInqActive &&
                    `🪨 O Inquebrável (${bonusInqPts} pts se treinar ${
                      String(bonusInqDias).match(/^\d+$/)
                        ? `${bonusInqDias} dias seguidos`
                        : bonusInqDias
                    })`}
                  {bonusInqActive && bonusDespActive ? ' | ' : ''}
                  {bonusDespActive &&
                    `⏰ O Desperta (+${bonusDespPts} pts se treinar antes das ${bonusDespHora})`}
                </Text>
              )}

              {/* 3. CRITÉRIO DE DESEMPATE */}
              <Text style={{ fontSize: 11, color: '#1E293B', fontWeight: '700', marginBottom: 2 }}>
                Critério de Desempate:
              </Text>
              {tiebreakers.map((item, tIdx) => (
                <Text key={tIdx} style={{ fontSize: 11, color: '#475569', marginLeft: 4 }}>
                  {tIdx + 1}º {item}
                </Text>
              ))}

              {/* 4. MURAL DO ADMINISTRADOR */}
              {muralTexto ? (
                <View
                  style={{
                    marginTop: 8,
                    paddingTop: 6,
                    borderTopWidth: 0.5,
                    borderTopColor: '#FFEDD5'
                  }}
                >
                  <Text style={{ fontSize: 11, color: '#9A3412', fontStyle: 'italic', lineHeight: 16 }}>
                    💬 "{muralTexto}"
                  </Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
