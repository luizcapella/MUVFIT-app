import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, TextInput, ScrollView } from 'react-native';
import { supabase } from '../../supabaseClient';

const MODALIDADES_COM_KM = ['Corrida', 'Caminhada', 'Bike'];

const modalidadesLista = [
  'Musculação', 'Aeróbico', 'Crossfit', 'Corrida',
  'Caminhada', 'Bike', 'Lutas', 'Esportes Coletivos', 'Passos Diários'
];

const getModalidadeLabel = (mod) => {
  const map = {
    Crossfit: '🏋️ Crossfit / Funcional',
    Musculação: '💪 Musculação',
    Aeróbico: '🔥 Aeróbico',
    Corrida: '🏃 Corrida',
    Caminhada: '🚶 Caminhada',
    Bike: '🚴 Bike',
    Lutas: '🥋 Lutas / Esp. Individuais',
    'Esportes Coletivos': '⚽ Esportes Coletivos',
    'Passos Diários': '👣 Passos Diários',
  };
  return map[mod] || mod;
};

const parseHoraMinutos = (horaStr) => {
  if (!horaStr || !/^\d{2}:\d{2}$/.test(horaStr)) return null;
  const [h, m] = horaStr.split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
};

const calcularDuracaoMinutos = (inicioStr, fimStr) => {
  const ini = parseHoraMinutos(inicioStr);
  const fim = parseHoraMinutos(fimStr);
  if (ini == null || fim == null) return null;
  let diff = fim - ini;
  if (diff < 0) diff += 24 * 60;
  return diff;
};

const calcularPontosBase = (mod, minutosRaw, kmRaw) => {
  const min = Number(minutosRaw) || 0;
  const km = Number(kmRaw) || 0;

  if (mod === 'Passos Diários') return Math.round(km * 0.1);
  if (MODALIDADES_COM_KM.includes(mod)) {
    const fatorKm = mod === 'Corrida' ? 1200 : mod === 'Bike' ? 400 : 800;
    return Math.round(km * fatorKm + min * 50);
  }
  const fatorMin = mod === 'Crossfit' ? 150 : mod === 'Musculação' ? 140 : 120;
  return Math.round(min * fatorMin);
};

const isHorarioDesperta = (horaStr, limiteStr = '07:30') => {
  if (!horaStr || !/^\d{2}:\d{2}$/.test(horaStr)) return false;
  return horaStr <= limiteStr;
};

const shiftIsoDate = (isoDate, deltaDays) => {
  const [y, m, d] = String(isoDate).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
};

export default function AdminPontosManuais({
  isOpen,
  setIsOpen,
  states,
  enabledActivities,
  selectedLeague = null,
  atletasAtivos = [],
  onSaved = null,
}) {
  const [horaInicio, setHoraInicio] = useState('06:30');
  const [horaFim, setHoraFim] = useState('07:15');
  const [pontosEditadosManualmente, setPontosEditadosManualmente] = useState(false);
  const [bonusInquebravelAuto, setBonusInquebravelAuto] = useState(false);
  const [streakInfo, setStreakInfo] = useState({ dias: 0, meta: 5 });
  const [salvando, setSalvando] = useState(false);

  const ligaAtual = selectedLeague || states?.manualLigaSelecionada;
  const leagueId = ligaAtual?.id ?? ligaAtual ?? null;
  const atletaId =
    states?.manualAtletaSelecionado?.user_id ||
    states?.manualAtletaSelecionado?.id ||
    null;

  const baseRules = ligaAtual?.rules?.base || {};
  const metaInquebravel = Number(baseRules.inquebravelDays || baseRules.streakDays || 5) || 5;
  const limiteDesperta = String(baseRules.despertaCutoff || '07:30');
  const ptsBonusDesperta = Number(baseRules.despertaBonusPoints || 500) || 500;
  const ptsBonusInquebravel = Number(baseRules.inquebravelBonusPoints || 1000) || 1000;

  const despertaAtivo = isHorarioDesperta(horaInicio, limiteDesperta);

  // Calcula Tempo (Minutos) automaticamente a partir de Horário Início e Fim
  useEffect(() => {
    if (!isOpen || !states?.setManualTempo) return;
    const diff = calcularDuracaoMinutos(horaInicio, horaFim);
    if (diff == null) return;
    states.setManualTempo(String(diff));
    setPontosEditadosManualmente(false);
  }, [isOpen, horaInicio, horaFim]);

  // Calcula sequência real de dias aprovados no banco para o Bônus Inquebrável
  useEffect(() => {
    let ativo = true;
    const checarSequencia = async () => {
      if (!isOpen || !atletaId || !states?.manualData) {
        if (ativo) {
          setBonusInquebravelAuto(false);
          setStreakInfo({ dias: 0, meta: metaInquebravel });
        }
        return;
      }

      try {
        let query = supabase
          .from('pending_workouts')
          .select('date, status, challenge_id')
          .eq('status', 'approved')
          .eq('user_id', atletaId);

        if (leagueId) query = query.eq('challenge_id', leagueId);

        const { data, error } = await query;
        if (!ativo || error || !Array.isArray(data)) return;

        const diasSet = new Set(
          data.map((r) => String(r.date || '').slice(0, 10)).filter(Boolean)
        );
        diasSet.add(String(states.manualData).slice(0, 10));

        let streak = 0;
        let cursor = String(states.manualData).slice(0, 10);
        while (diasSet.has(cursor)) {
          streak += 1;
          cursor = shiftIsoDate(cursor, -1);
        }

        setStreakInfo({ dias: streak, meta: metaInquebravel });
        setBonusInquebravelAuto(streak >= metaInquebravel);
      } catch {
        if (ativo) setBonusInquebravelAuto(false);
      }
    };

    checarSequencia();
    return () => { ativo = false; };
  }, [isOpen, atletaId, leagueId, states?.manualData, metaInquebravel]);

  // Preenche pontuação automaticamente ao mudar modalidade, tempo ou KM (a menos que o admin edite)
  useEffect(() => {
    if (!states?.manualModalidade || pontosEditadosManualmente) return;
    const calculado = calcularPontosBase(
      states.manualModalidade,
      states.manualTempo,
      states.manualDistancia
    );
    states.setManualPontos(calculado > 0 ? String(calculado) : '');
  }, [states?.manualModalidade, states?.manualTempo, states?.manualDistancia, pontosEditadosManualmente]);

  const totalBonusPts = useMemo(() => {
    return (despertaAtivo ? ptsBonusDesperta : 0) + (bonusInquebravelAuto ? ptsBonusInquebravel : 0);
  }, [despertaAtivo, bonusInquebravelAuto, ptsBonusDesperta, ptsBonusInquebravel]);

  const pontosFinais = (Number(states?.manualPontos) || 0) + totalBonusPts;

  if (!isOpen || !states) return null;

  const handleSalvar = async () => {
    if (!leagueId || !atletaId || !states.manualModalidade || !states.manualData || !states.manualPontos) {
      alert('⚠️ Erro: Selecione liga, atleta, modalidade, data e pontuação.');
      return;
    }

    setSalvando(true);
    try {
      const payload = {
        user_id: String(atletaId),
        challenge_id: String(leagueId),
        activity: states.manualModalidade,
        date: String(states.manualData).slice(0, 10),
        duration_minutes: Number(states.manualTempo) || 0,
        km_distance: MODALIDADES_COM_KM.includes(states.manualModalidade) || states.manualModalidade === 'Passos Diários'
          ? (Number(states.manualDistancia) || 0)
          : 0,
        points_computed: pontosFinais,
        status: 'approved',
      };

      const { error } = await supabase.from('pending_workouts').insert([payload]);
      if (error) {
        alert(`❌ Erro ao salvar no banco: ${error.message}`);
        return;
      }

      const nomeAtleta =
        states.manualAtletaSelecionado?.name ||
        states.manualAtletaSelecionado?.nome ||
        'Atleta';

      states.setManualPontos('');
      states.setManualTempo('');
      states.setManualDistancia('');
      setPontosEditadosManualmente(false);

      if (typeof onSaved === 'function') await onSaved();
      alert(`✅ Sucesso! ${pontosFinais} pts salvos para ${nomeAtleta} (Bônus: ${
        [despertaAtivo && 'Desperta', bonusInquebravelAuto && 'Inquebrável'].filter(Boolean).join(' + ') || 'Nenhum'
      }).`);
    } catch (err) {
      alert(`❌ Falha inesperada: ${err?.message || err}`);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <View style={{ marginBottom: 12, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' }}>
      <TouchableOpacity
        onPress={() => setIsOpen(!isOpen)}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, backgroundColor: '#F8FAFC', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}
      >
        <Text style={{ fontSize: 14, fontWeight: '700', color: '#1E3A8A' }}>➕ Adicionar Pontos Manualmente</Text>
        <Text style={{ fontSize: 12, color: '#64748B', fontWeight: 'bold' }}>{isOpen ? '▲ RECOLHER' : '▼ EXPANDIR'}</Text>
      </TouchableOpacity>

      <View style={{ padding: 12, backgroundColor: '#F1F5F9' }}>
        {/* a. ATLETA */}
        <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>a. Selecionar Atleta Ativo *</Text>
        <View style={{ position: 'relative', marginBottom: 12, zIndex: states.openManualDropdown === 'atleta' ? 99998 : 9 }}>
          <TouchableOpacity
            onPress={() => states.setOpenManualDropdown(states.openManualDropdown === 'atleta' ? null : 'atleta')}
            style={{ height: 38, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, justifyContent: 'center', paddingHorizontal: 12, backgroundColor: '#FFFFFF' }}
          >
            <Text style={{ fontSize: 13, color: states.manualAtletaSelecionado ? '#1E3A8A' : '#94A3B8', fontWeight: states.manualAtletaSelecionado ? '700' : '400' }}>
              {states.manualAtletaSelecionado
                ? (states.manualAtletaSelecionado.name || states.manualAtletaSelecionado.nome || 'Atleta')
                : 'Selecione um atleta ativo...'}
            </Text>
          </TouchableOpacity>
          {states.openManualDropdown === 'atleta' && (
            <View style={{ position: 'absolute', top: 40, left: 0, right: 0, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, maxHeight: 150, elevation: 5, zIndex: 99999 }}>
              <ScrollView nestedScrollEnabled>
                {atletasAtivos.length === 0 ? (
                  <Text style={{ padding: 10, fontSize: 12, color: '#94A3B8', textAlign: 'center' }}>Nenhum atleta ativo nesta liga</Text>
                ) : atletasAtivos.map((atleta) => (
                  <TouchableOpacity
                    key={atleta.id || atleta.user_id}
                    onPress={() => { states.setManualAtletaSelecionado(atleta); states.setOpenManualDropdown(null); }}
                    style={{ padding: 10, borderBottomWidth: 0.5, borderBottomColor: '#E2E8F0' }}
                  >
                    <Text style={{ fontSize: 13, color: '#334155' }}>{atleta.name || atleta.nome || 'Atleta MuvFit'}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

        {/* b. MODALIDADE */}
        <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>b. Modalidade de Treino *</Text>
        <View style={{ position: 'relative', marginBottom: 12, zIndex: states.openManualDropdown === 'modalidade' ? 99997 : 8 }}>
          <TouchableOpacity
            onPress={() => states.setOpenManualDropdown(states.openManualDropdown === 'modalidade' ? null : 'modalidade')}
            style={{ height: 38, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, justifyContent: 'center', paddingHorizontal: 12, backgroundColor: '#FFFFFF' }}
          >
            <Text style={{ fontSize: 13, color: states.manualModalidade ? '#1E3A8A' : '#94A3B8', fontWeight: states.manualModalidade ? '700' : '400' }}>
              {states.manualModalidade ? getModalidadeLabel(states.manualModalidade) : 'Selecione a atividade realizada...'}
            </Text>
          </TouchableOpacity>
          {states.openManualDropdown === 'modalidade' && (
            <View style={{ position: 'absolute', top: 40, left: 0, right: 0, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, maxHeight: 180, elevation: 5, zIndex: 99999 }}>
              <ScrollView nestedScrollEnabled>
                {modalidadesLista.map((mod) => {
                  const estaHabilitada = !enabledActivities || enabledActivities[mod] !== false;
                  return (
                    <TouchableOpacity
                      key={mod}
                      disabled={!estaHabilitada}
                      onPress={() => {
                        setPontosEditadosManualmente(false);
                        states.setManualModalidade(mod);
                        states.setManualDistancia('');
                        states.setOpenManualDropdown(null);
                      }}
                      style={{ padding: 10, borderBottomWidth: 0.5, borderBottomColor: '#E2E8F0', backgroundColor: !estaHabilitada ? '#F1F5F9' : 'transparent' }}
                    >
                      <Text style={{ fontSize: 13, color: !estaHabilitada ? '#94A3B8' : '#334155' }}>
                        {getModalidadeLabel(mod)} {!estaHabilitada ? '(DESATIVADA)' : ''}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>

        {/* c. DATA + HORÁRIO INÍCIO / FIM */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
          <View style={{ flex: 1.2 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>c. Data da Atividade *</Text>
            <View style={{ height: 38, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, backgroundColor: '#FFFFFF', justifyContent: 'center', paddingHorizontal: 8 }}>
              <input
                type="date"
                value={states.manualData || ''}
                onChange={(e) => e.target.value && states.setManualData(e.target.value)}
                style={{ width: '100%', border: 'none', outline: 'none', background: 'transparent', fontSize: 13, fontWeight: '700', color: '#1E3A8A' }}
              />
            </View>
          </View>
          <View style={{ flex: 0.9 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>Horário Início *</Text>
            <View style={{ height: 38, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, backgroundColor: '#FFFFFF', justifyContent: 'center', paddingHorizontal: 8 }}>
              <input
                type="time"
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
                style={{ width: '100%', border: 'none', outline: 'none', background: 'transparent', fontSize: 13, fontWeight: '700', color: '#1E3A8A' }}
              />
            </View>
          </View>
          <View style={{ flex: 0.9 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>Horário Fim *</Text>
            <View style={{ height: 38, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, backgroundColor: '#FFFFFF', justifyContent: 'center', paddingHorizontal: 8 }}>
              <input
                type="time"
                value={horaFim}
                onChange={(e) => setHoraFim(e.target.value)}
                style={{ width: '100%', border: 'none', outline: 'none', background: 'transparent', fontSize: 13, fontWeight: '700', color: '#1E3A8A' }}
              />
            </View>
          </View>
        </View>

        {/* d/e. TEMPO (AUTO) E DISTÂNCIA */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>d. Tempo (Minutos - Auto)</Text>
            <TextInput
              value={states.manualTempo}
              editable={false}
              placeholder="Auto"
              style={{ height: 38, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, paddingHorizontal: 12, fontSize: 13, fontWeight: '700', color: '#1E3A8A', backgroundColor: '#E2E8F0', textAlign: 'center' }}
            />
          </View>
          {(MODALIDADES_COM_KM.includes(states.manualModalidade) || states.manualModalidade === 'Passos Diários') && (
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>
                {states.manualModalidade === 'Passos Diários' ? 'e. Passos' : 'e. Distância (KM)'}
              </Text>
              <TextInput
                value={states.manualDistancia}
                onChangeText={(v) => { setPontosEditadosManualmente(false); states.setManualDistancia(v); }}
                placeholder={states.manualModalidade === 'Passos Diários' ? 'Ex: 8000' : 'Ex: 5.5'}
                keyboardType="numeric"
                style={{ height: 38, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, paddingHorizontal: 12, fontSize: 13, backgroundColor: '#FFFFFF', textAlign: 'center' }}
              />
            </View>
          )}
        </View>

        {/* f. PONTUAÇÃO CALCULADA */}
        <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>f. Pontuação Base (Auto) *</Text>
        <TextInput
          value={states.manualPontos}
          onChangeText={(v) => { setPontosEditadosManualmente(true); states.setManualPontos(v); }}
          placeholder="Calculado automaticamente..."
          keyboardType="numeric"
          style={{ height: 38, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, paddingHorizontal: 12, fontSize: 13, backgroundColor: '#FFFFFF', marginBottom: 12 }}
        />

        {/* g. BÔNUS AUTOMÁTICOS */}
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 6, borderWidth: 1, borderColor: '#CBD5E1', padding: 10, marginBottom: 14, gap: 4 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: '#1E3A8A' }}>g. Bônus Automáticos da Liga:</Text>
          <Text style={{ fontSize: 12, color: despertaAtivo ? '#15803D' : '#64748B' }}>
            ⏰ O Desperta (início até {limiteDesperta}): {despertaAtivo ? `Ativo (+${ptsBonusDesperta} pts)` : 'Não atingido'}
          </Text>
          <Text style={{ fontSize: 12, color: bonusInquebravelAuto ? '#15803D' : '#64748B' }}>
            🪨 O Inquebrável ({streakInfo.dias}/{streakInfo.meta} dias): {bonusInquebravelAuto ? `Ativo (+${ptsBonusInquebravel} pts)` : 'Sequência abaixo da meta'}
          </Text>
          <Text style={{ fontSize: 12, fontWeight: '800', color: '#F97316', marginTop: 2 }}>
            Total a computar: {pontosFinais} pts
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleSalvar}
          disabled={salvando}
          style={{ backgroundColor: salvando ? '#94A3B8' : '#10B981', paddingVertical: 12, borderRadius: 6, alignItems: 'center' }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>
            {salvando ? 'SALVANDO...' : 'SALVAR ADIÇÃO DE PONTOS'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
