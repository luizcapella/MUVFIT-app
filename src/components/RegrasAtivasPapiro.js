// src/components/RegrasAtivasPapiro.js
import React from 'react';
import { View, Text, ScrollView } from 'react-native';

const ACTIVITY_LABELS = {
  banco: 'Banco de Pontos',
  passos: 'Passos Diários',
  km: 'KM percorrido',
  tempo: 'Tempo de Atividade'
};

function normalizeActivityKey(activity) {
  if (!activity) return '';
  const clean = String(activity)
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .trim();
  const lower = clean.toLowerCase();

  if (lower.includes('muscul')) return 'Musculação';
  if (lower.includes('aerób') || lower.includes('aerob')) return 'Aeróbico';
  if (lower.includes('cross')) return 'Crossfit';
  if (lower.includes('corrid')) return 'Corrida';
  if (lower.includes('caminh')) return 'Caminhada';
  if (lower.includes('bike') || lower.includes('cicl')) return 'Bike';
  if (lower.includes('luta')) return 'Lutas';
  if (lower.includes('coletiv')) return 'Esportes Coletivos';
  if (lower.includes('passos')) return 'Passos Diários';
  return clean;
}

function formatStepLine(step, unit) {
  if (!step || !step.pts) return null;
  const v1 = step.t1 || step.k1 || '';
  const v2 = step.t2 || step.k2 || '';
  if (step.type === 'Acima') {
    return `• Acima de ${v1} ${unit} = ${step.pts} pts`;
  }
  return `• Entre ${v1} e ${v2} ${unit} = ${step.pts} pts`;
}

function getModalidadeLines(rules, activityName) {
  const mods = rules?.modalidades || {};
  const enabledMap = rules?.enabledActivities || {};
  const base = rules?.base || {};
  const lines = [];

  // Caso especial: Passos Diários
  if (activityName === 'Passos Diários') {
    const p = mods.PassosDiarios || {};
    if (p.passosMultEnabled && p.passosMultValue) {
      lines.push(`🔢 Multiplicador ativo: seus passos diários serão multiplicados por ${p.passosMultValue}x.`);
      return lines;
    }
    if (base?.desempates?.passos?.enabled) {
      lines.push('ℹ️ Esta modalidade está habilitada apenas como critério de desempate.');
      return lines;
    }
    return lines;
  }

  // Se a modalidade não está habilitada na liga, retorna vazio
  if (enabledMap[activityName] === false) {
    return null;
  }

  const mapByName = {
    'Musculação': {
      data: mods.Musculacao,
      tempoEn: 'muscTempoMinEnabled', tempoMin: 'muscTempoMinMinutes', tempoPts: 'muscTempoMinPoints',
      stepTempoEn: 'muscStepEnabled', stepTempoList: 'muscStepsList'
    },
    'Aeróbico': {
      data: mods.Aerobico,
      tempoEn: 'aeroTempoMinEnabled', tempoMin: 'aeroTempoMinMinutes', tempoPts: 'aeroTempoMinPoints',
      stepTempoEn: 'aeroStepEnabled', stepTempoList: 'aeroStepsList'
    },
    'Crossfit': {
      data: mods.Crossfit,
      tempoEn: 'crossTempoMinEnabled', tempoMin: 'crossTempoMinMinutes', tempoPts: 'crossTempoMinPoints',
      stepTempoEn: 'crossStepEnabled', stepTempoList: 'crossStepsList'
    },
    'Lutas': {
      data: mods.Lutas,
      tempoEn: 'lutasTempoMinEnabled', tempoMin: 'lutasTempoMinMinutes', tempoPts: 'lutasTempoMinPoints'
    },
    'Esportes Coletivos': {
      data: mods.EsportesColetivos,
      tempoEn: 'coletivosTempoMinEnabled', tempoMin: 'coletivosTempoMinMinutes', tempoPts: 'coletivosTempoMinPoints'
    },
    'Corrida': {
      data: mods.Corrida,
      tempoEn: 'corrTempoMinEnabled', tempoMin: 'corrTempoMinMinutes', tempoPts: 'corrTempoMinPoints',
      stepTempoEn: 'corrStepTempoEnabled', stepTempoList: 'corrTimeStepsList',
      kmEn: 'corrKmMinEnabled', kmDist: 'corrKmMinDistance', kmPts: 'corrKmMinPoints',
      stepKmEn: 'corrStepKmEnabled', stepKmList: 'corrKmStepsList'
    },
    'Caminhada': {
      data: mods.Caminhada,
      tempoEn: 'camiTempoMinEnabled', tempoMin: 'camiTempoMinMinutes', tempoPts: 'camiTempoMinPoints',
      stepTempoEn: 'camiStepTempoEnabled', stepTempoList: 'camiTimeStepsList',
      kmEn: 'camiKmMinEnabled', kmDist: 'camiKmMinDistance', kmPts: 'camiKmMinPoints',
      stepKmEn: 'camiStepKmEnabled', stepKmList: 'camiKmStepsList'
    },
    'Bike': {
      data: mods.Bike,
      tempoEn: 'bikeTempoMinEnabled', tempoMin: 'bikeTempoMinMinutes', tempoPts: 'bikeTempoMinPoints',
      stepTempoEn: 'bikeStepTempoEnabled', stepTempoList: 'bikeTimeStepsList',
      kmEn: 'bikeKmMinEnabled', kmDist: 'bikeKmMinDistance', kmPts: 'bikeKmMinPoints',
      stepKmEn: 'bikeStepKmEnabled', stepKmList: 'bikeKmStepsList'
    }
  };

  const cfg = mapByName[activityName];
  if (!cfg || !cfg.data) return lines;
  const d = cfg.data;

  // Tempo Mínimo Proporcional
  if (cfg.tempoEn && d[cfg.tempoEn] && d[cfg.tempoMin] && d[cfg.tempoPts]) {
    lines.push(`⏱️ Tempo mínimo: ${d[cfg.tempoMin]} minutos = ${d[cfg.tempoPts]} pontos`);
  }

  // Steps de Tempo
  if (cfg.stepTempoEn && d[cfg.stepTempoEn] && Array.isArray(d[cfg.stepTempoList])) {
    const valid = d[cfg.stepTempoList].map(s => formatStepLine(s, 'min')).filter(Boolean);
    if (valid.length > 0) {
      lines.push('📊 Por faixa de tempo:');
      valid.forEach(l => lines.push(l));
    }
  }

  // KM Mínimo
  if (cfg.kmEn && d[cfg.kmEn] && d[cfg.kmDist] && d[cfg.kmPts]) {
    lines.push(`📏 Distância mínima: ${d[cfg.kmDist]} km = ${d[cfg.kmPts]} pontos`);
  }

  // Steps de KM
  if (cfg.stepKmEn && d[cfg.stepKmEn] && Array.isArray(d[cfg.stepKmList])) {
    const valid = d[cfg.stepKmList].map(s => formatStepLine(s, 'km')).filter(Boolean);
    if (valid.length > 0) {
      lines.push('📊 Por faixa de quilometragem (KM):');
      valid.forEach(l => lines.push(l));
    }
  }

  return lines;
}

export default function RegrasAtivasPapiro({
  selectedActivity,
  selectedLeagues = []
}) {
  if (!Array.isArray(selectedLeagues) || selectedLeagues.length === 0) {
    return null;
  }

  const activityKey = normalizeActivityKey(selectedActivity);

  // Filtra apenas ligas onde a modalidade está habilitada (ou Passos Diários como desempate)
  const visibleLeagues = selectedLeagues
    .map((liga) => {
      const rules = liga?.rules || {};
      const enabledMap = rules?.enabledActivities || {};
      const base = rules?.base || {};

      if (!activityKey) return { liga, lines: [] };

      if (activityKey === 'Passos Diários') {
        const isEnabled = enabledMap['Passos Diários'] === true;
        const isTiebreaker = base?.desempates?.passos?.enabled === true;
        if (!isEnabled && !isTiebreaker) return null;
      } else {
        if (enabledMap[activityKey] === false) return null;
      }

      const lines = getModalidadeLines(rules, activityKey);
      if (lines === null) return null;
      return { liga, lines };
    })
    .filter(Boolean);

  if (visibleLeagues.length === 0) {
    return null;
  }

  return (
    <View
      style={{
        backgroundColor: '#FFF7ED',
        borderWidth: 1,
        borderColor: '#FFEDD5',
        borderRadius: 8,
        padding: 12,
        marginBottom: 16,
        maxHeight: 240,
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
        {visibleLeagues.map(({ liga, lines }, idx) => {
          const rules = liga?.rules || {};
          const base = rules?.base || {};

          const desempatesList = Object.entries(base?.desempates || {})
            .filter(([, v]) => v && v.enabled)
            .sort((a, b) => parseInt(a[1].ordem || 99, 10) - parseInt(b[1].ordem || 99, 10))
            .map(([key, v]) => `${v.ordem} ${ACTIVITY_LABELS[key] || key}`);

          const hasInq = base.bonusInquebravelEnabled && base.bonusInquebravelPoints;
          const hasDesp = base.bonusDespertaEnabled && base.bonusDespertaPoints;
          const despTime = `${String(base.bonusDespertaHour || '06').padStart(2, '0')}:${String(base.bonusDespertaMin || '00').padStart(2, '0')}`;
          const muralText = (base.muralText || '').trim();

          return (
            <View
              key={liga?.id || idx}
              style={{
                marginBottom: idx < visibleLeagues.length - 1 ? 14 : 0,
                paddingBottom: idx < visibleLeagues.length - 1 ? 12 : 0,
                borderBottomWidth: idx < visibleLeagues.length - 1 ? 1.5 : 0,
                borderBottomColor: '#FDBA74'
              }}
            >
              {/* TÍTULO */}
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#EA580C', marginBottom: 4 }}>
                📜 Regras Ativas da Modalidade: ({liga?.title || liga?.name || 'Liga'})
              </Text>

              {/* 1. MODALIDADE */}
              {activityKey ? (
                <View style={{ marginBottom: 6 }}>
                  <Text style={{ fontSize: 12, color: '#334155', fontWeight: '700', marginBottom: 2 }}>
                    ✨ {selectedActivity}
                  </Text>
                  {lines.map((line, lIdx) => (
                    <Text key={lIdx} style={{ fontSize: 11, color: '#475569', fontWeight: '600', marginLeft: line.startsWith('•') ? 8 : 0 }}>
                      {line}
                    </Text>
                  ))}
                </View>
              ) : null}

              {/* 2. BASE E BÔNUS */}
              {(base.dailyPointsEnabled || base.travaRepeticaoEnabled || hasInq || hasDesp) && (
                <View style={{ marginBottom: 6 }}>
                  <Text style={{ fontSize: 11, color: '#1E293B', fontWeight: '700', marginBottom: 2 }}>
                    Base de Dados e Bônus:
                  </Text>
                  {base.dailyPointsEnabled && base.dailyPointsMax ? (
                    <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '600', marginBottom: 2 }}>
                      🚫 Limite Diário: Máximo de {base.dailyPointsMax} pontos por dia.
                    </Text>
                  ) : null}
                  {base.travaRepeticaoEnabled && base.travaRepeticaoMax ? (
                    <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '600', marginBottom: 2 }}>
                      🔒 Envio Diário: Máximo de {base.travaRepeticaoMax} envio(s) por modalidade por dia.
                    </Text>
                  ) : null}
                  {(hasInq || hasDesp) && (
                    <Text style={{ fontSize: 11, color: '#EA580C', fontWeight: '600' }}>
                      {hasInq && `🪨 O Inquebrável (+${base.bonusInquebravelPoints} pts se treinar ${base.bonusInquebravelDays} dias seguidos)`}
                      {hasInq && hasDesp ? ' | ' : ''}
                      {hasDesp && `⏰ O Desperta (+${base.bonusDespertaPoints} pts se treinar antes das ${despTime})`}
                    </Text>
                  )}
                </View>
              )}

              {/* 3. CRITÉRIO DE DESEMPATE */}
              {desempatesList.length > 0 && (
                <View style={{ marginBottom: muralText ? 6 : 0 }}>
                  <Text style={{ fontSize: 11, color: '#1E293B', fontWeight: '700', marginBottom: 2 }}>
                    Critério de Desempate:
                  </Text>
                  {desempatesList.map((item, dIdx) => (
                    <Text key={dIdx} style={{ fontSize: 11, color: '#475569', marginLeft: 4 }}>
                      {item}
                    </Text>
                  ))}
                </View>
              )}

              {/* 4. MURAL DO ADMINISTRADOR */}
              {muralText ? (
                <View style={{ marginTop: 6, paddingTop: 6, borderTopWidth: 0.5, borderTopColor: '#FFEDD5' }}>
                  <Text style={{ fontSize: 11, color: '#9A3412', fontStyle: 'italic', lineHeight: 16 }}>
                    💬 "{muralText}"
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
