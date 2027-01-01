// src/components/WorkoutModal.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import CustomPicker from './CustomPicker';
import RegrasAtivasPapiro from './RegrasAtivasPapiro';
import { supabase } from '../../supabaseClient';

export default function WorkoutModal({
  isOpen,
  onClose,
  selectedActivity,
  setSelectedActivity,
  workoutDate,
  setWorkoutDate,
  workoutCaption,
  setWorkoutCaption,
  kmInput,
  setKmInput,
  handleTriggerPhoto,
  photoEvidence,
  setPhotoEvidence,
  onSubmit,
  submitting,
  challenges = [],
  memberships = [],
  currentUser
}) {
  const showKmInput = selectedActivity.includes('Corrida') || selectedActivity.includes('Caminhada') || selectedActivity.includes('Bike');
  const [showDatePicker, setShowDatePicker] = useState(false);
  // 📸 MEMÓRIA LOCAL: ADICIONAIS DA CENTRAL DE EVIDÊNCIAS (FOTO 2 E FOTO 3)
  const [photoEvidence2, setPhotoEvidence2] = useState(null);
  const [photoEvidence3, setPhotoEvidence3] = useState(null);
  // ⏱️ MEMÓRIA LOCAL: HORÁRIOS DE INÍCIO E FIM DO TREINO
  const [startHour, setStartHour] = useState('08');
  const [startMinute, setStartMinute] = useState('00');
  const [endHour, setEndHour] = useState('09');
  const [endMinute, setEndMinute] = useState('00');

  // 🏆 MULTI-SELEÇÃO DE LIGAS ONDE O USUÁRIO É ATLETA ATIVO
  const [selectedLeagueIds, setSelectedLeagueIds] = useState([]);
  const [myMemberships, setMyMemberships] = useState(memberships || []);

  useEffect(() => {
    if (!isOpen || !currentUser?.id) return;

    async function fetchMyActiveLeagues() {
      const { data, error } = await supabase
        .from('league_memberships')
        .select('*')
        .eq('user_id', currentUser.id);

      if (!error && Array.isArray(data)) {
        setMyMemberships(data);
      }
    }

    fetchMyActiveLeagues();
  }, [isOpen, currentUser?.id]);

  const activeLeagues = (challenges || []).filter(challenge =>
    (myMemberships || []).some(m => {
      const idDaLiga = m.league_id ?? m.challenge_id;
      const statusNormalizado = String(m.status || '').trim().toUpperCase();
      return (
        String(idDaLiga) === String(challenge.id) &&
        String(m.user_id) === String(currentUser?.id) &&
        statusNormalizado === 'ATLETA ATIVO'
      );
    })
  );

  // 🎯 Mapeia o nome exibido no dropdown para a chave salva em rules.enabledActivities (dinâmico para todas as modalidades)
  const getActivityRuleKey = (activityLabel) => {
    if (!activityLabel) return '';
    if (activityLabel.includes('Musculação')) return 'Musculação';
    if (activityLabel.includes('Crossfit')) return 'Crossfit';
    if (activityLabel.includes('Aeróbico')) return 'Aeróbico';
    if (activityLabel.includes('Corrida')) return 'Corrida';
    if (activityLabel.includes('Caminhada')) return 'Caminhada';
    if (activityLabel.includes('Bike')) return 'Bike';
    if (activityLabel.includes('Lutas')) return 'Lutas';
    if (activityLabel.includes('Esportes Coletivos')) return 'Esportes Coletivos';
    if (activityLabel.includes('Passos Diários')) return 'Passos Diários';
    return activityLabel;
  };

  const currentRuleKey = getActivityRuleKey(selectedActivity);

  // Verifica dinamicamente em qualquer liga selecionada se a modalidade atual está desabilitada no Admin
  // Exceção inteligente: para "Passos Diários", permite enviar se estiver habilitado como atividade OU como critério de desempate
  const blockedLeagues = selectedLeagueIds
    .map(id => activeLeagues.find(l => String(l.id) === String(id)))
    .filter(league => {
      if (!league) return false;
      const enabledMap = league.rules?.enabledActivities;
      const isActivityEnabled = !enabledMap || enabledMap[currentRuleKey] !== false;

      if (currentRuleKey === 'Passos Diários') {
        const isTiebreakerEnabled = !!league.rules?.base?.desempates?.passos?.enabled;
        return !isActivityEnabled && !isTiebreakerEnabled;
      }

      return !isActivityEnabled;
    });
const hasBlockedLeague = blockedLeagues.length > 0;
  const isSubmitDisabled = submitting || !photoEvidence || hasBlockedLeague;
  const handleAddLeague = (leagueId) => {
    if (!leagueId) return;
    const strId = String(leagueId);
    setSelectedLeagueIds((prev) =>
      prev.includes(strId) ? prev : [...prev, strId]
    );
  };
  const handleRemoveLeague = (leagueId) => {
    setSelectedLeagueIds((prev) =>
      prev.filter((id) => String(id) !== String(leagueId))
    );
  };
  // 🧮 CALCULO AUTOMÁTICO DE TEMPO TOTAL EM MINUTOS
  const calcularTempoTotal = () => {
    const inicioAbsoluto = (parseInt(startHour) * 60) + parseInt(startMinute);
    const fimAbsoluto = (parseInt(endHour) * 60) + parseInt(endMinute);
    let diferenca = fimAbsoluto - inicioAbsoluto;
    if (diferenca <= 0) diferenca += 1440; // Trava automática de virada de dia (24h)
    return diferenca;
  };

  // Matrizes de opções para as roletas
  const listaHoras = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
  const listaMinutos = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

  const handleConfirmSubmit = async () => {
    if (activeLeagues.length > 0 && selectedLeagueIds.length === 0) {
      alert('Selecione pelo menos uma liga para enviar este treino.');
      return;
    }
    if (hasBlockedLeague) {
      return;
    }

    // 🔒 Trava de Repetição por liga, dia e modalidade
    if (currentUser?.id && workoutDate && selectedLeagueIds.length > 0) {
      const targetDay = String(workoutDate).slice(0, 10);
      const targetKey = getActivityRuleKey(selectedActivity).trim().toLowerCase();

      const leaguesWithLock = selectedLeagueIds
        .map(id => activeLeagues.find(l => String(l.id) === String(id)))
        .filter(league => league?.rules?.base?.travaRepeticaoEnabled);

      if (leaguesWithLock.length > 0) {
                try {
          const normalizedUserId = String(currentUser.id).trim();
          const leagueIdsToCheck = leaguesWithLock.map(l => String(l.id));

          const { data: existingRows, error } = await supabase
            .from('pending_workouts')
            .select('id, user_id, challenge_id, activity, date, status')
            .eq('user_id', normalizedUserId)
            .in('challenge_id', leagueIdsToCheck)
            .eq('date', targetDay)
            .neq('status', 'rejected');

          if (!error && Array.isArray(existingRows)) {
            for (const league of leaguesWithLock) {
              const maxPerDay = Math.max(1, Number(league?.rules?.base?.travaRepeticaoMax) || 1);
              const countSameDaySameMod = existingRows.filter(row => {
                const rowUserId = String(row.user_id || '').trim();
                if (rowUserId !== normalizedUserId) return false;
                if (String(row.challenge_id) !== String(league.id)) return false;
                if (String(row.date || '').slice(0, 10) !== targetDay) return false;
                return getActivityRuleKey(row.activity).trim().toLowerCase() === targetKey;
              }).length;

              if (countSameDaySameMod >= maxPerDay) {
                const leagueName = league.title || league.name || 'Liga';
                alert(
                  `Trava de Repetição ativa na liga "${leagueName}": limite de ${maxPerDay}x ao dia para ${currentRuleKey || selectedActivity}.`
                );
                return;
              }
            }
          }
        } catch (lockErr) {
          console.log('Erro ao verificar Trava de Repetição:', lockErr);
        }
      }
    }

    if (onSubmit) {
      onSubmit(selectedLeagueIds, {
        startTime: `${startHour}:${startMinute}`,
        endTime: `${endHour}:${endMinute}`,
        durationMinutes: calcularTempoTotal(),
        photoEvidence2,
        photoEvidence3,
      });
    }
  };

  return (
    <Modal visible={isOpen} animationType="slide" transparent={false}>
      <View style={styles.container}>
        {/* CABEÇALHO DO MODAL */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>REGISTRAR TREINO</Text>
          <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
            <Text style={styles.closeBtnText}>Fechar ✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <RegrasAtivasPapiro
  selectedActivity={selectedActivity}
  selectedLeagues={(challenges || []).filter(c =>
    (selectedLeagueIds || []).some(id => String(id) === String(c.id))
  )}
/>

          {/* 🎯 SELETOR DE LIGAS ATIVAS (MULTI-SELEÇÃO) */}
          <View style={{ marginBottom: 12, marginTop: 4 }}>
            <Text style={styles.label}>🏆 Selecione a(s) Liga(s) para enviar este treino:</Text>

            <View style={{ borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, backgroundColor: '#FFFFFF', overflow: 'hidden', height: 40, justifyContent: 'center' }}>
              <select
                value=""
                onChange={(e) => handleAddLeague(e.target.value)}
                style={{
                  width: '100%',
                  height: '100%',
                  padding: '0 10px',
                  border: 'none',
                  outline: 'none',
                  fontSize: '13px',
                  color: '#334155',
                  backgroundColor: 'transparent',
                  cursor: 'pointer'
                }}
              >
                <option value="">+ Adicionar liga...</option>
                {activeLeagues
                  .filter(l => !selectedLeagueIds.includes(String(l.id)))
                  .map(league => (
                    <option key={league.id} value={String(league.id)}>
                      {league.title || league.name || 'Liga'}
                    </option>
                  ))}
              </select>
            </View>

            {/* ETIQUETAS (CHIPS) DAS LIGAS SELECIONADAS COM BOTÃO X */}
            {selectedLeagueIds.length > 0 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {selectedLeagueIds.map(id => {
                  const leagueObj = activeLeagues.find(l => String(l.id) === String(id));
                  const label = leagueObj?.title || leagueObj?.name || 'Liga';
                  return (
                    <View key={id} style={styles.leagueChip}>
                      <Text style={styles.leagueChipText}>{label}</Text>
                      <TouchableOpacity onPress={() => handleRemoveLeague(id)}>
                        <Text style={styles.leagueChipRemove}>✕</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={{ fontSize: 12, color: '#EF4444', marginTop: 6 }}>
                {activeLeagues.length === 0
                  ? 'Você não está como ATLETA ATIVO em nenhuma liga no momento.'
                  : 'Selecione pelo menos uma liga acima para enviar o treino.'}
              </Text>
            )}

            {/* ⚠️ AVISO DE MODALIDADE BLOQUEADA EM ALGUMA LIGA SELECIONADA */}
            {hasBlockedLeague && (
              <View style={{ marginTop: 8 }}>
                {blockedLeagues.map(league => (
                  <Text
                    key={`blocked-${league.id}`}
                    style={{ fontSize: 12, color: '#DC2626', fontWeight: '700', marginTop: 2 }}
                  >
                    Essa modalidade não está disponível na liga {league.title || league.name || 'Liga'}
                  </Text>
                ))}
              </View>
            )}
          </View>

          {/* SELETOR DE MODALIDADE */}
          <CustomPicker
            label="💪 Escolha a Atividade:"
            selectedValue={selectedActivity}
            onValueChange={(val) => setSelectedActivity(val)}
            options={[
              { label: '💪 Musculação', value: '💪 Musculação' },
              { label: '🏋️ Crossfit / Funcional', value: '🏋️ Crossfit / Funcional' },
              { label: '🔥 Aeróbico', value: '🔥 Aeróbico' },
              { label: '🏃 Corrida', value: '🏃 Corrida' },
              { label: '🚶 Caminhada', value: '🚶 Caminhada' },
              { label: '🚴 Bike', value: '🚴 Bike' },
              { label: '🥋 Lutas / Esportes Individuais', value: '🥋 Lutas / Esportes Individuais' },
              { label: '⚽ Esportes Coletivos', value: '⚽ Esportes Coletivos' },
              { label: '👣 Passos Diários', value: '👣 Passos Diários' }
            ]}
          />

          {/* 📅 SELETOR DE DATA VISUAL NATIVO (CALENDÁRIO CLICÁVEL) */}
          <Text style={styles.label}>📅 Data do Treino (AAAA-MM-DD):</Text>
          <View style={{ marginBottom: 12, height: 40, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, backgroundColor: '#FFFFFF', justifyContent: 'center', paddingHorizontal: 8 }}>
            <input
              type="date"
              value={workoutDate}
              onChange={(e) => {
                if (e.target.value) {
                  setWorkoutDate(e.target.value);
                }
              }}
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                outline: 'none',
                backgroundColor: 'transparent',
                fontSize: '13px',
                fontFamily: 'sans-serif',
                fontWeight: '700',
                color: '#1E3A8A',
                cursor: 'pointer'
              }}
            />
          </View>

          {/* ⏱️ BLOCO DE HORÁRIOS E CÁLCULO DE TEMPO (FICA OCULTO EM PASSOS DIÁRIOS) */}
          {!selectedActivity.includes('Passos Diários') && (
            <View style={{ marginBottom: 12, backgroundColor: '#F8FAFC', padding: 10, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' }}>
              <Text style={[styles.label, { marginBottom: 8, fontSize: 13 }]}>⏰ Horário de Início e Fim da Atividade:</Text>
              
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <Text style={{ fontSize: 12, color: '#475569', fontWeight: '600' }}>Horário de Início:</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <select
                    value={startHour}
                    onChange={(e) => setStartHour(e.target.value)}
                    style={{ height: 30, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, backgroundColor: '#FFFFFF', paddingHorizontal: 4, fontSize: 12, fontWeight: '700', color: '#1E3A8A', outline: 'none' }}
                  >
                    {listaHoras.map(h => <option key={`sh-${h}`} value={h}>{h}</option>)}
                  </select>
                  <Text style={{ marginHorizontal: 4, fontWeight: 'bold', color: '#64748B' }}>:</Text>
                  <select
                    value={startMinute}
                    onChange={(e) => setStartMinute(e.target.value)}
                    style={{ height: 30, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, backgroundColor: '#FFFFFF', paddingHorizontal: 4, fontSize: 12, fontWeight: '700', color: '#1E3A8A', outline: 'none' }}
                  >
                    {listaMinutos.map(m => <option key={`sm-${m}`} value={m}>{m}</option>)}
                  </select>
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                <Text style={{ fontSize: 12, color: '#475569', fontWeight: '600' }}>Horário de Término:</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <select
                    value={endHour}
                    onChange={(e) => setEndHour(e.target.value)}
                    style={{ height: 30, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, backgroundColor: '#FFFFFF', paddingHorizontal: 4, fontSize: 12, fontWeight: '700', color: '#1E3A8A', outline: 'none' }}
                  >
                    {listaHoras.map(h => <option key={`eh-${h}`} value={h}>{h}</option>)}
                  </select>
                  <Text style={{ marginHorizontal: 4, fontWeight: 'bold', color: '#64748B' }}>:</Text>
                  <select
                    value={endMinute}
                    onChange={(e) => setEndMinute(e.target.value)}
                    style={{ height: 30, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, backgroundColor: '#FFFFFF', paddingHorizontal: 4, fontSize: 12, fontWeight: '700', color: '#1E3A8A', outline: 'none' }}
                  >
                    {listaMinutos.map(m => <option key={`em-${m}`} value={m}>{m}</option>)}
                  </select>
                </View>
              </View>

              <View style={{ marginTop: 4, paddingTop: 6, borderTopWidth: 0.5, borderTopColor: '#CBD5E1', flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 13, color: '#16A34A', fontWeight: '700' }}>
                  ⏳ Tempo total Calculado: {calcularTempoTotal()} minutos
                </Text>
              </View>
            </View>
          )}

          {/* 🏃 DISTÂNCIA PERCORRIDA CONDICIONAL (SÓ PARA CORRIDA, CAMINHADA E BIKE) */}
          {showKmInput && (
            <View style={{ marginBottom: 12 }}>
              <Text style={styles.label}>🏃 Distância Percorrida (em KM):</Text>
              <TextInput
                style={[styles.input, { height: 40, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, backgroundColor: '#FFFFFF', paddingHorizontal: 12, fontSize: 13, color: '#334155', marginTop: 4 }]}
                value={kmInput}
                onChangeText={setKmInput}
                placeholder="Digite a distância percorrida (Ex: 5.5)"
                keyboardType="numeric"
              />
            </View>
          )}

          {/* 👣 CAIXA EXCLUSIVA DE PASSOS (SÓ SE EXPANDE SE FOR SELECIONADO PASSOS DIÁRIOS) */}
          {selectedActivity.includes('Passos Diários') && (
            <View style={{ marginBottom: 12 }}>
              <Text style={styles.label}>👣 Quantidade de Passos Registrados:</Text>
              <TextInput
                style={[styles.input, { height: 40, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, backgroundColor: '#FFFFFF', paddingHorizontal: 12, fontSize: 13, color: '#334155', marginTop: 4 }]}
                value={typeof stepsInput !== 'undefined' ? stepsInput : kmInput}
                onChangeText={typeof setStepsInput !== 'undefined' ? setStepsInput : setKmInput}
                placeholder="Digite a quantidade total de passos (Ex: 10000)"
                keyboardType="numeric"
              />
            </View>
          )}

          {/* COMENTÁRIOS ADICIONAIS */}
          <Text style={styles.label}>📝 Legenda / Observações:</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={workoutCaption}
            onChangeText={setWorkoutCaption}
            placeholder="Conta um pouco como foi o treino hoje!"
            multiline
            numberOfLines={3}
          />

          {/* 📸 CENTRAL TRIPÉ DE EVIDÊNCIAS FOTOGRÁFICAS (A, B E C) */}
          <Text style={[styles.label, { marginBottom: 8, marginTop: 12 }]}>📸 Comprovantes e Evidências do Treino:</Text>

          {/* 🔴 EVIDÊNCIA A: OBRIGATÓRIA */}
          <View style={{ marginBottom: 14, backgroundColor: '#FFFFFF', padding: 10, borderRadius: 6, borderWidth: 1, borderColor: '#E2E8F0' }}>
            <Text style={{ fontSize: 12, color: '#334155', fontWeight: '700', marginBottom: 6 }}>a. Evidência de Treino 1 (Obrigatório) *</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity
                  onPress={() => handleTriggerPhoto('camera', setPhotoEvidence)}
                  style={{ backgroundColor: '#1E3A8A', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 4 }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>📸 Tirar Foto</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleTriggerPhoto('gallery', setPhotoEvidence)}
                  style={{ backgroundColor: '#0284C7', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 4 }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>🖼️ Galeria</Text>
                </TouchableOpacity>
              </View>
              {photoEvidence && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <img src={photoEvidence} style={{ width: 34, height: 34, borderRadius: 4, backgroundColor: '#CBD5E1' }} alt="Evidência 1" />
                  <TouchableOpacity onPress={() => setPhotoEvidence(null)} style={{ backgroundColor: '#EF4444', width: 24, height: 24, borderRadius: 4, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* 🟡 EVIDÊNCIA B: OPCIONAL */}
          <View style={{ marginBottom: 14, backgroundColor: '#FFFFFF', padding: 10, borderRadius: 6, borderWidth: 1, borderColor: '#E2E8F0' }}>
            <Text style={{ fontSize: 12, color: '#334155', fontWeight: '700', marginBottom: 6 }}>b. Evidência de Treino 2 (Opcional)</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity
                  onPress={() => handleTriggerPhoto('camera', setPhotoEvidence2)}
                  style={{ backgroundColor: '#1E3A8A', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 4 }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>📸 Tirar Foto</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleTriggerPhoto('gallery', setPhotoEvidence2)}
                  style={{ backgroundColor: '#0284C7', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 4 }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>🖼️ Galeria</Text>
                </TouchableOpacity>
              </View>
              {photoEvidence2 && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <img src={photoEvidence2} style={{ width: 34, height: 34, borderRadius: 4, backgroundColor: '#CBD5E1' }} alt="Evidência 2" />
                  <TouchableOpacity onPress={() => setPhotoEvidence2(null)} style={{ backgroundColor: '#EF4444', width: 24, height: 24, borderRadius: 4, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* 🟡 EVIDÊNCIA C: OPCIONAL */}
          <View style={{ marginBottom: 16, backgroundColor: '#FFFFFF', padding: 10, borderRadius: 6, borderWidth: 1, borderColor: '#E2E8F0' }}>
            <Text style={{ fontSize: 12, color: '#334155', fontWeight: '700', marginBottom: 6 }}>c. Evidência de Treino 3 (Opcional)</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity
                  onPress={() => handleTriggerPhoto('camera', setPhotoEvidence3)}
                  style={{ backgroundColor: '#1E3A8A', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 4 }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>📸 Tirar Foto</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleTriggerPhoto('gallery', setPhotoEvidence3)}
                  style={{ backgroundColor: '#0284C7', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 4 }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>🖼️ Galeria</Text>
                </TouchableOpacity>
              </View>
              {photoEvidence3 && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <img src={photoEvidence3} style={{ width: 34, height: 34, borderRadius: 4, backgroundColor: '#CBD5E1' }} alt="Evidência 3" />
                  <TouchableOpacity onPress={() => setPhotoEvidence3(null)} style={{ backgroundColor: '#EF4444', width: 24, height: 24, borderRadius: 4, justifyContent: 'center', alignItems: 'center' }}>
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>🗑️</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          </View>

          {/* BOTÃO FINAL DE SALVAR */}
          <TouchableOpacity
            style={[
              styles.submitBtn,
              isSubmitDisabled && { backgroundColor: '#94A3B8', opacity: 0.65 }
            ]}
            onPress={handleConfirmSubmit}
            disabled={isSubmitDisabled}
          >
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitBtnText}>🏆 ENVIAR TREINO PARA VALIDAÇÃO</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  header: { padding: 16, backgroundColor: '#1e3a8a', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  closeBtn: { backgroundColor: '#dc2626', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  closeBtnText: { color: '#ffffff', fontSize: 12, fontWeight: 'bold' },
  scrollContent: { padding: 16 },
  label: { fontSize: 13, fontWeight: 'bold', color: '#1e3a8a', marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 6, padding: 10, fontSize: 14, color: '#0f172a' },
  textArea: { height: 80, textAlignVertical: 'top' },
  photoBtn: { backgroundColor: '#f97316', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 8, marginBottom: 16 },
  photoBtnSuccess: { backgroundColor: '#22c55e' },
  photoBtnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 13 },
  submitBtn: { backgroundColor: '#1e3a8a', paddingVertical: 14, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  submitBtnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 },
  leagueChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E3A8A',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20
  },
  leagueChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
    marginRight: 8
  },
  leagueChipRemove: {
    color: '#FCA5A5',
    fontSize: 13,
    fontWeight: 'bold'
  }
});
