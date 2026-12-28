// src/screens/DashboardScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, TextInput, Alert, Image } from 'react-native';
import { supabase } from '../../supabaseClient';
import CustomPicker from '../components/CustomPicker';
import AthleteGoals from '../components/AthleteGoals';
import AthleteGallery from '../components/AthleteGallery';
import ModalidadesGrafico from '../components/ModalidadesGrafico';
import KmTotalGrafico from '../components/KmTotalGrafico';
import TempoAtividadeGrafico from '../components/TempoAtividadeGrafico';
import TreinoCalendarioModal from '../components/TreinoCalendarioModal';

export default function DashboardScreen({
  currentUser,
  fetchDataFromSupabase,
  challenges,
  selectedProfileId,
  setIsWeightChartModalOpen,
  setIsModalityRadarModalOpen,
  setIsKmChartModalOpen,
  setIsTimeChartModalOpen,
  weightHistoryList,
  setWeightHistoryList,
  setWeightMetaInput
}) {

  // Calendário do Atleta
  const [modalCalendarioVisivel, setModalCalendarioVisivel] = useState(false);

    const [userLeagueIds, setUserLeagueIds] = useState([]);
  const targetProfileId = selectedProfileId || currentUser?.id || null;
  
// Seletor de Liga
  useEffect(() => {
    let active = true;
    async function loadUserLeagues() {
      if (!targetProfileId) {
        if (active) setUserLeagueIds([]);
        return;
      }
      const { data, error } = await supabase
        .from('league_memberships')
        .select('challenge_id, status')
        .eq('user_id', targetProfileId);

      if (!error && active) {
        const ids = (data || [])
          .filter((m) => m.status === 'active' || m.status === 'approved' || !m.status)
          .map((m) => String(m.challenge_id));
        setUserLeagueIds(ids);
      }
    }
    loadUserLeagues();
    return () => { active = false; };
  }, [targetProfileId]);
  
  // Controle da Janela de Tempo em Atividade
  const [modalTempoVisivelLocal, setModalTempoVisivelLocal] = useState(false);

  // Controle da Janela de KM Percorridos
  const [modalKmVisivelLocal, setModalKmVisivelLocal] = useState(false);
   
  // Controle da Janela de Gráfico de Modalidades
  const [modalityRadarModalOpen, setModalityRadarModalOpen] = useState(false);

  // Controle de Galeria do Atleta
  const [isAthleteGalleryOpen, setIsAthleteGalleryOpen] = useState(false);

  // Controle de Metas Pessoais
  const [isAthleteGoalsOpen, setIsAthleteGoalsOpen] = useState(false);

  // Controle do modal de edição de perfil
  const [isEditPerfilModalOpen, setIsEditPerfilModalOpen] = useState(false);

  // 🔄 Esteira de Carregamento Nativa: Alinhada com o gráfico do App.js
  useEffect(() => {
    const fetchAthleteWeightsDirectly = async () => {
      const targetUserId = selectedProfileId || currentUser?.id;
      if (!targetUserId) return;

      try {
        const { data, error } = await supabase
          .from('athlete_weights')
          .select('*')
          .eq('user_id', targetUserId);

        if (error) throw error;

        if (data && typeof setWeightHistoryList === 'function') {
          const sortedData = data.sort(
            (a, b) => new Date(a.period + '-01') - new Date(b.period + '-01')
          );
          setWeightHistoryList(sortedData);

          const lastMetaRecord = [...data].reverse().find(w => w.meta !== null);
          if (lastMetaRecord && typeof setWeightMetaInput === 'function') {
            setWeightMetaInput(String(lastMetaRecord.meta));
          }
        }
      } catch (err) {
        console.error('Erro ao carregar histórico de evolução de peso:', err);
      }
    };

    fetchAthleteWeightsDirectly();
  }, [selectedProfileId, currentUser?.id, setWeightHistoryList, setWeightMetaInput]);

  // Controle do modal de edição de perfil
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isLeaguePickerOpen, setIsLeaguePickerOpen] = useState(false);
  const isOwner = !selectedProfileId || selectedProfileId === currentUser?.id;
  const targetUserId = selectedProfileId || currentUser?.id;
  // Estados dos campos do Perfil do Atleta
const [profileName, setProfileName] = useState('');
const [profileNickname, setProfileNickname] = useState('');
const [profileBirthDate, setProfileBirthDate] = useState('');
const [profileGender, setProfileGender] = useState('Masculino');
const [profileAvatar, setProfileAvatar] = useState('');
const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    let active = true;

    const loadProfileData = async () => {
      if (!targetUserId) return;

      if (isOwner && !selectedProfileId && currentUser) {
        setProfileName(currentUser.full_name || currentUser.name || '');
        setProfileNickname(currentUser.nickname || '');
        setProfileBirthDate(currentUser.birth_date || '');
        setProfileGender(currentUser.gender || 'Masculino');
        setProfileAvatar(currentUser.avatar_url || currentUser.avatar || '');
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, nickname, birth_date, gender, avatar_url')
        .eq('id', targetUserId)
        .maybeSingle();

      if (!active || error || !data) return;

      let formattedBirth = data.birth_date || '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(formattedBirth)) {
        const [y, m, d] = formattedBirth.split('-');
        formattedBirth = `${d}/${m}/${y}`;
      }

      setProfileName(data.full_name || '');
      setProfileNickname(data.nickname || '');
      setProfileBirthDate(formattedBirth);
      setProfileGender(data.gender || 'Masculino');
      setProfileAvatar(data.avatar_url || '');
    };

    loadProfileData();
    return () => {
      active = false;
    };
  }, [targetUserId, selectedProfileId, isOwner, currentUser]);
  
  // Estado da Liga Selecionada no filtro individualizado
  const [selectedLeagueFilter, setSelectedLeagueFilter] = useState('all');
  
  // Status real do atleta na liga (TELESPECTADOR, ATLETA PENDENTE, ATLETA ATIVO)
  const [athleteStatus, setAthleteStatus] = useState('TELESPECTADOR');
  const [athletePoints, setAthletePoints] = useState(0);
  const [athleteSteps, setAthleteSteps] = useState(0);
  const [athleteMedals, setAthleteMedals] = useState({ gold: 0, silver: 0, bronze: 0 });
  const [athleteBank, setAthleteBank] = useState(0);
  
  // ✅ Busca todos os treinos sem filtros de coluna (evita erro 400 / 42703) e filtra com segurança no JS
  useEffect(() => {
    const fetchAthleteStats = async () => {
      const targetUserId = selectedProfileId || currentUser?.id;
      if (!targetUserId) return;

      try {
        const { data, error } = await supabase
          .from('pending_workouts')
          .select('id, user_id, challenge_id, status, activity, date, created_at, points_computed, km_distance')
          .eq('status', 'approved');

        if (error || !Array.isArray(data)) return;

        const now = new Date();
        const isInCurrentSeason = (dateStr, durationRaw) => {
          const d = new Date(String(dateStr).includes('T') ? dateStr : `${dateStr}T12:00:00`);
          if (isNaN(d)) return false;
          const dur = String(durationRaw || 'mensal').toLowerCase();

          if (dur.includes('seman')) {
            const startCurrentWeek = new Date(
              now.getFullYear(),
              now.getMonth(),
              now.getDate() - now.getDay(),
              0, 0, 0, 0
            );
            return d >= startCurrentWeek;
          }
          if (dur.includes('anu')) {
            return d.getFullYear() === now.getFullYear();
          }
          const startCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
          return d >= startCurrentMonth;
        };

        // Agrupa os pontos por liga e por dia para aplicar o Teto Diário
        const dailyByLeague = {}; // { leagueId: { 'YYYY-MM-DD': somaDosPontos } }
        let totalSteps = 0;

        data.forEach((w) => {
          const sameUser = String(w.user_id || w.athlete_id || '') === String(targetUserId);
          const isApproved = String(w.status || '').toLowerCase() === 'approved';
          const leagueId = String(w.challenge_id || w.league_id || '');
          const sameLeague =
            selectedLeagueFilter === 'all' ||
            leagueId === String(selectedLeagueFilter);

          if (!sameUser || !isApproved || !sameLeague) return;

          const leagueObj = (challenges || []).find(c => String(c.id) === leagueId);
          const duration = leagueObj?.rules?.base?.leagueDuration || 'mensal';
          const rawDate = w.workout_date || w.date || w.created_at;

          if (!isInCurrentSeason(rawDate, duration)) return;

          const dayKey = String(rawDate).slice(0, 10);
          if (!dailyByLeague[leagueId]) dailyByLeague[leagueId] = {};
          dailyByLeague[leagueId][dayKey] = (dailyByLeague[leagueId][dayKey] || 0) + (Number(w.points_computed) || 0);

          if (String(w.activity || '').includes('Passos Diários')) {
            totalSteps += Number(w.km_distance) || 0;
          }
        });

        let totalPts = 0;
        let totalBank = 0;

        Object.entries(dailyByLeague).forEach(([leagueId, daysMap]) => {
          const leagueObj = (challenges || []).find(c => String(c.id) === leagueId);
          const base = leagueObj?.rules?.base || {};
          const hasCap = Boolean(base.dailyPointsEnabled);
          const dailyCap = Number(base.dailyPointsMax) || 0;

          Object.values(daysMap).forEach((dayTotal) => {
            if (hasCap && dailyCap > 0 && dayTotal > dailyCap) {
              totalPts += dailyCap;
              totalBank += (dayTotal - dailyCap);
            } else {
              totalPts += dayTotal;
            }
          });
        });

        setAthletePoints(totalPts);
        setAthleteBank(totalBank);
        setAthleteSteps(totalSteps);
        // Calcula medalhas (Ouro/Prata/Bronze) nas temporadas encerradas
        const getSeasonKey = (dateStr, durationRaw) => {
          const d = new Date(String(dateStr).includes('T') ? dateStr : `${dateStr}T12:00:00`);
          if (isNaN(d)) return null;
          const dur = String(durationRaw || 'mensal').toLowerCase();

          if (dur.includes('seman')) {
            const startCurrent = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay(), 0, 0, 0, 0);
            if (d >= startCurrent) return null; // ignora temporada atual
            const weekStart = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
            return `W-${weekStart.getFullYear()}-${weekStart.getMonth() + 1}-${weekStart.getDate()}`;
          }
          if (dur.includes('anu')) {
            if (d.getFullYear() >= now.getFullYear()) return null;
            return `Y-${d.getFullYear()}`;
          }
          // Mensal (padrão)
          const startCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
          if (d >= startCurrentMonth) return null;
          return `M-${d.getFullYear()}-${d.getMonth() + 1}`;
        };

        const leaguesToCheck =
          selectedLeagueFilter === 'all'
            ? (challenges || [])
            : (challenges || []).filter(c => String(c.id) === String(selectedLeagueFilter));

        let gold = 0;
        let silver = 0;
        let bronze = 0;

        leaguesToCheck.forEach((league) => {
          const duration = league?.rules?.base?.leagueDuration || 'mensal';
          const seasonsMap = {};

          data.forEach((w) => {
            const isApproved = String(w.status || '').toLowerCase() === 'approved';
            const sameLeague = String(w.challenge_id || w.league_id || '') === String(league.id);
            if (!isApproved || !sameLeague) return;

            const rawDate = w.workout_date || w.date || w.created_at;
            const sKey = getSeasonKey(rawDate, duration);
            if (!sKey) return;

            const uid = String(w.user_id || w.athlete_id || '');
            if (!uid) return;
            const pts = Number(w.points_computed) || 0;

            if (!seasonsMap[sKey]) seasonsMap[sKey] = {};
            seasonsMap[sKey][uid] = (seasonsMap[sKey][uid] || 0) + pts;
          });

          Object.values(seasonsMap).forEach((userTotals) => {
            const ranking = Object.entries(userTotals)
              .sort((a, b) => b[1] - a[1]);
            const pos = ranking.findIndex(([uid]) => uid === String(targetUserId));
            if (pos === 0) gold += 1;
            else if (pos === 1) silver += 1;
            else if (pos === 2) bronze += 1;
          });
        });

        setAthleteMedals({ gold, silver, bronze });
      } catch (err) {
        console.log('Erro ao calcular estatísticas do atleta:', err);
      }
    };

    fetchAthleteStats();
  }, [selectedProfileId, currentUser?.id, selectedLeagueFilter, challenges]);
  
  useEffect(() => {
    const fetchAthleteStatus = async () => {
      const targetUserId = selectedProfileId || currentUser?.id;
      const targetLeagueId =
        selectedLeagueFilter !== 'all'
          ? selectedLeagueFilter
          : challenges?.[0]?.id;

      if (!targetUserId || !targetLeagueId) {
        setAthleteStatus('TELESPECTADOR');
        return;
      }

      try {
        const { data } = await supabase
          .from('league_memberships')
          .select('status')
          .eq('user_id', targetUserId)
          .eq('league_id', targetLeagueId)
          .maybeSingle();

        setAthleteStatus(data?.status || 'TELESPECTADOR');
      } catch (err) {
        console.log('Erro ao buscar status do atleta:', err);
        setAthleteStatus('TELESPECTADOR');
      }
    };

    fetchAthleteStatus();
  }, [selectedProfileId, currentUser?.id, selectedLeagueFilter, challenges]);

  const getStatusDisplay = () => {
    if (athleteStatus === 'ATLETA ATIVO') {
      return { label: 'Atleta Ativo', color: '#22c55e' };
    }
    if (athleteStatus === 'ATLETA PENDENTE') {
      return { label: 'Atleta Pendente', color: '#facc15' };
    }
    return { label: 'Telespectador', color: '#60a5fa' };
  };

  const statusDisplay = getStatusDisplay();

  const calculateComputedAge = (dateString) => {
    if (!dateString) return '--';
    const parts = dateString.split('/');
    if (parts.length !== 3) return '--';
    
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    
    const today = new Date();
    const birthDate = new Date(year, month, day);
    
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? `${age} anos` : '--';
  };

  const handleBirthDateChange = (text) => {
    const cleaned = text.replace(/\D/g, '');
    let formatted = cleaned;
    if (cleaned.length > 2) {
      formatted = `${cleaned.slice(0, 2)}/${cleaned.slice(2)}`;
    }
    if (cleaned.length > 4) {
      formatted = `${cleaned.slice(0, 2)}/${cleaned.slice(2, 4)}/${cleaned.slice(4, 8)}`;
    }
    setProfileBirthDate(formatted);
  };

  async function uploadAvatarFile(file, origemLabel) {
    const uid = targetUserId || currentUser?.id;
    if (!uid) {
      Alert.alert('Erro', 'Usuário não identificado.');
      return;
    }

    setSavingProfile(true);
    try {
      const rawExt = (file.name || '').split('.').pop()?.toLowerCase();
      const mimeExt = (file.type || '').split('/')[1]?.toLowerCase();
      const ext = rawExt && rawExt !== file.name ? rawExt : (mimeExt || 'jpg');
      const safeExt = ext === 'jpeg' ? 'jpg' : ext;
      const filePath = `${uid}-${Date.now()}.${safeExt}`;

      const { error } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
          contentType: file.type || `image/${safeExt}`
        });

      if (error) {
        Alert.alert('Erro no Upload', error.message);
        return;
      }

      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
      setProfileAvatar(`${publicUrl}?t=${Date.now()}`);
      Alert.alert('Sucesso!', `${origemLabel} Clique em GRAVAR PERFIL.`);
    } finally {
      setSavingProfile(false);
    }
  }

  function abrirSeletorFoto(usarCamera = false) {
    try {
      if (typeof document === 'undefined') return;
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      if (usarCamera) input.setAttribute('capture', 'environment');
      input.style.display = 'none';
      document.body.appendChild(input);

      input.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (input.parentNode) input.parentNode.removeChild(input);
        if (!file) return;
        await uploadAvatarFile(
          file,
          usarCamera ? 'Foto capturada!' : 'Imagem carregada da galeria!'
        );
      };

      input.click();
    } catch (err) {
      console.log(err);
    }
  }

  async function handleTakePhoto() {
    abrirSeletorFoto(true);
  }

  async function handlePickFromGallery() {
    abrirSeletorFoto(false);
  }

  async function handleSaveProfile() {
    if (!profileName.trim() || !profileNickname.trim()) {
      Alert.alert('Atenção', 'Nome Completo e Apelido são campos obrigatórios.');
      return;
    }
    setSavingProfile(true);
    try {
      let isoBirthDate = null;
      if (profileBirthDate.length === 10) {
        const parts = profileBirthDate.split('/');
        isoBirthDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
      }

      const uid = targetUserId || currentUser?.id;
      const cleanAvatarUrl = profileAvatar ? String(profileAvatar).split('?')[0] : '';

      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: profileName.trim(),
          nickname: profileNickname.trim(),
          birth_date: isoBirthDate,
          gender: profileGender,
          avatar_url: cleanAvatarUrl
        })
        .eq('id', uid);
      if (error) {
        Alert.alert('Erro ao Salvar', error.message);
        return;
      }

      Alert.alert('Sucesso!', 'Perfil de atleta atualizado com sucesso!');
      setIsEditModalOpen(false);
      if (fetchDataFromSupabase) await fetchDataFromSupabase();
    } catch (err) {
      console.log(err);
    } finally {
      setSavingProfile(false);
    }
  }

   const filteredChallenges = Array.isArray(challenges)
    ? challenges.filter(c => userLeagueIds.includes(String(c?.id || '')))
    : [];

  const leagueOptions = [
    { label: '🌐 Todas as Ligas (Somatório Geral)', value: 'all' },
    ...filteredChallenges.map(c => ({
      label: String(c?.title || 'Desafio'),
      value: String(c?.id || '')
    }))
  ];

    useEffect(() => {
    if (
      selectedLeagueFilter &&
      selectedLeagueFilter !== 'all' &&
      !userLeagueIds.includes(String(selectedLeagueFilter))
    ) {
      if (setSelectedLeagueFilter) setSelectedLeagueFilter('all');
    }
  }, [targetProfileId, userLeagueIds.join(',')]);


  const getSelectedLeagueLabel = () => {
    const found = leagueOptions.find(o => o.value === selectedLeagueFilter);
    return found ? found.label : '🌐 Selecionar Liga';
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      
      {/* SEÇÃO CARD PERFIL ATLETA */}
      <View style={styles.profileHeaderCard}>
        <Image 
          source={{ uri: profileAvatar || 'https://picsum.photos' }} 
          style={styles.profileImageAvatar} 
        />
        <View style={styles.profileMetaInfo}>
          <Text style={styles.athleteProfileName}>👋 {profileNickname || profileName || 'Atleta MuvFit'}</Text>
          <Text style={styles.athleteAgeLabel}>📅 Idade: {calculateComputedAge(profileBirthDate)}</Text>
          {selectedLeagueFilter !== 'all' && (
            <Text style={styles.statusBadgeText}>
              ⚙️ Status:{' '}
              <Text style={{ color: statusDisplay.color, fontWeight: 'bold' }}>
                {statusDisplay.label}
              </Text>
            </Text>
          )}
          
          {isOwner && (
            <TouchableOpacity style={styles.editProfileTriggerBtn} onPress={() => setIsEditModalOpen(true)}>
              <Text style={styles.editProfileTriggerBtnText}>📝 EDITAR PERFIL</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* JANELA DE SELEÇÃO DE LIGAS COM SOBREPOSIÇÃO MODAL */}
      <View style={styles.leagueFilterSectionBox}>
        <Text style={styles.pickerFieldLabelTitle}>🔍 Visualizar Desempenho por Liga:</Text>
        <TouchableOpacity style={styles.leaguePickerTriggerBtn} onPress={() => setIsLeaguePickerOpen(true)}>
          <Text style={styles.leaguePickerTriggerBtnText}>{getSelectedLeagueLabel()} ▾</Text>
        </TouchableOpacity>
      </View>

      {/* JANELA FLUTUANTE QUE SOBREPÕE TODOS OS ITENS DA TELA */}
      <Modal visible={isLeaguePickerOpen} transparent={true} animationType="fade">
        <TouchableOpacity 
          style={styles.modalOverlayBackground} 
          activeOpacity={1} 
          onPress={() => setIsLeaguePickerOpen(false)}
        >
          <View style={styles.leaguePickerModalContentCard}>
            <Text style={styles.leaguePickerModalTitleHeader}>Selecione a Liga para Individualizar:</Text>
            <ScrollView style={styles.leagueOptionsListArea}>
              {leagueOptions.map((option) => {
                const isSelected = option.value === selectedLeagueFilter;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[styles.leagueOptionItemRow, isSelected && styles.leagueOptionItemRowActive]}
                    onPress={() => {
                      setIsLeaguePickerOpen(false);
                      setTimeout(() => {
                        if (setSelectedLeagueFilter) {
                          setSelectedLeagueFilter(option.value);
                        }
                      }, 50);
                    }}
                  >
                    <Text style={[styles.leagueOptionItemText, isSelected && styles.leagueOptionItemTextActive]}>
                      {option.label} {isSelected && ' ✓'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <TouchableOpacity style={styles.leaguePickerCancelBtn} onPress={() => setIsLeaguePickerOpen(false)}>
              <Text style={styles.leaguePickerCancelBtnText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 🎯 ABA COLAPSÁVEL: METAS PESSOAIS */}
      <TouchableOpacity
        onPress={() => setIsAthleteGoalsOpen(!isAthleteGoalsOpen)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 14,
          backgroundColor: '#FFFFFF',
          borderRadius: 8,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          marginBottom: 16,
          marginTop: 4
        }}
      >
        <Text style={{ fontSize: 14, fontWeight: '700', color: '#1E3A8A' }}>🎯 Minhas Metas Pessoais</Text>
        <Text style={{ fontSize: 12, color: '#64748B', fontWeight: 'bold' }}>{isAthleteGoalsOpen ? '▲ RECOLHER' : '▼ EXPANDIR'}</Text>
      </TouchableOpacity>

      {isAthleteGoalsOpen && (
        <View style={{ marginBottom: 16 }}>
          <AthleteGoals
            isOpen={isAthleteGoalsOpen}
            setIsOpen={setIsAthleteGoalsOpen}
            userId={targetUserId}
            isOwner={isOwner}
            readOnly={!isOwner}
          />
        </View>
      )}

      {/* QUADRO DE MEDALHAS COMPACTO */}
      <View style={styles.squareMedalDisplayCard}>
        <Text style={styles.blockTitleHeader}>🥇 Quadro Geral de Medalhas</Text>
        <View style={styles.medalsBadgeInlineRow}>
          <View style={styles.medalItemCol}>
            <Text style={styles.medalBigEmoji}>🥇</Text>
            <Text style={styles.medalCounterText}>{athleteMedals.gold} x Ouro</Text>
          </View>
          <View style={styles.medalItemCol}>
            <Text style={styles.medalBigEmoji}>🥈</Text>
            <Text style={styles.medalCounterText}>{athleteMedals.silver} x Prata</Text>
          </View>
          <View style={styles.medalItemCol}>
            <Text style={styles.medalBigEmoji}>🥉</Text>
            <Text style={styles.medalCounterText}>{athleteMedals.bronze} x Bronze</Text>
          </View>
        </View>
      </View>

      {/* GRADE DE QUADRADOS INFORMATIVOS */}
      <View style={styles.quadGridDataWrapperRow}>
        <View style={styles.infoSquareDataBox}>
          <Text style={styles.squareBigNumberValue}>{athletePoints}</Text>
          <Text style={styles.squareSubLabelLabel}>🏆 PONTOS</Text>
        </View>

        <View style={styles.infoSquareDataBox}>
          <Text style={styles.squareBigNumberValue}>{athleteBank}</Text>
          <Text style={styles.squareSubLabelLabel}>🏦 BANCO</Text>
        </View>

        <View style={styles.infoSquareDataBox}>
          <Text style={styles.squareBigNumberValue}>{athleteSteps}</Text>
          <Text style={styles.squareSubLabelLabel}>🚶 PASSOS</Text>
        </View>
      </View>

      {/* 📊 SEÇÃO DE EVOLUÇÃO E ESTATÍSTICAS DO ATLETA */}
      <View style={{ marginTop: 16, marginBottom: 16 }}>
        <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#1E3A8A', marginBottom: 12 }}>
          📊 Evolução & Estatísticas do Atleta
        </Text>

        <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
          <TouchableOpacity
            style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3 }}
            onPress={() => typeof setIsWeightChartModalOpen === 'function' && setIsWeightChartModalOpen(true)}
          >
            <Text style={{ fontSize: 20, marginBottom: 4 }}>⚖️</Text>
            <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#1E293B' }}>Evolução de Peso</Text>
            <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>Ver histórico e gráficos</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0', elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 3 }}
            onPress={() => setModalityRadarModalOpen(true)}
          >
            <Text style={{ fontSize: 20, marginBottom: 4 }}>📊</Text>
            <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#1E293B' }}>Modalidades</Text>
            <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>Top práticas em %</Text>
          </TouchableOpacity>
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <TouchableOpacity
            style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0' }}
            onPress={() => setModalKmVisivelLocal(true)}
          >
            <Text style={{ fontSize: 20, marginBottom: 4 }}>🏃</Text>
            <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#1E293B' }}>KM Total Percorrido</Text>
            <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>Distância acumulada</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#E2E8F0' }}
            onPress={() => setModalTempoVisivelLocal(true)}
          >
            <Text style={{ fontSize: 20, marginBottom: 4 }}>⏱️</Text>
            <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#1E293B' }}>Tempo de Atividade</Text>
            <Text style={{ fontSize: 12, color: '#64748B', marginTop: 2 }}>Minutos em movimento</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 🖼️ ABA COLAPSÁVEL: GALERIA DE FOTOS DO ATLETA */}
      <TouchableOpacity
        onPress={() => setIsAthleteGalleryOpen(!isAthleteGalleryOpen)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 14,
          backgroundColor: '#FFFFFF',
          borderRadius: 8,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          marginBottom: 20,
          marginTop: 12
        }}
      >
        <Text style={{ fontSize: 14, fontWeight: '700', color: '#1E3A8A' }}>🖼️ Galeria de Fotos do Atleta</Text>
        <Text style={{ fontSize: 12, color: '#64748B', fontWeight: 'bold' }}>{isAthleteGalleryOpen ? '▲ RECOLHER' : '▼ EXPANDIR'}</Text>
      </TouchableOpacity>
{isAthleteGalleryOpen && (
  <View style={{ marginBottom: 20 }}>
     <AthleteGallery
            isOpen={isAthleteGalleryOpen}
            setIsOpen={setIsAthleteGalleryOpen}
            userId={targetUserId}
            currentUser={currentUser}
            isOwner={isOwner}
            challenges={challenges}
          />
        </View>
      )}

      {/* 📅 BOTÃO HORIZONTAL: ACESSAR CALENDÁRIO DE TREINOS */}
      <TouchableOpacity
        style={{ backgroundColor: '#1E3A8A', borderRadius: 12, padding: 14, marginBottom: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: '#1D4ED8', elevation: 2 }}
        onPress={() => setModalCalendarioVisivel(true)}
      >
        <Text style={{ fontSize: 18 }}>📅</Text>
        <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>Visualizar Calendário de Treinos</Text>
      </TouchableOpacity>

      <ModalidadesGrafico 
        isOpen={modalityRadarModalOpen} 
        onClose={() => setModalityRadarModalOpen(false)} 
        userId={selectedProfileId || currentUser?.id}
        challenges={challenges}
      />

      <KmTotalGrafico 
        isOpen={modalKmVisivelLocal} 
        onClose={() => setModalKmVisivelLocal(false)} 
        userId={selectedProfileId || currentUser?.id}
        challenges={challenges}
      />

      <TempoAtividadeGrafico 
        isOpen={modalTempoVisivelLocal} 
        onClose={() => setModalTempoVisivelLocal(false)} 
        userId={selectedProfileId || currentUser?.id}
        challenges={challenges}
      />
      <TreinoCalendarioModal 
        isOpen={modalCalendarioVisivel} 
        onClose={() => setModalCalendarioVisivel(false)}
        userId={selectedProfileId || currentUser?.id}
        challenges={challenges}
      />

      {/* MODAL WINDOW: EDITAR PERFIL DO ATLETA */}
      <Modal visible={isEditModalOpen} animationType="slide" transparent={false}>
        <View style={styles.modalFullWrapper}>
          <View style={styles.modalNavbarHeaderTop}>
            <Text style={styles.modalNavbarTitleText}>✏️ Editar Perfil do Atleta</Text>
            <TouchableOpacity style={styles.modalCloseTriggerBtn} onPress={() => setIsEditModalOpen(false)}>
              <Text style={styles.modalCloseTriggerBtnText}>Fechar ✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalScrollBodyArea}>
            <Text style={styles.formSectionFieldLabel}>📸 Foto de Perfil:</Text>
            <View style={styles.avatarMediaRowBox}>
              <Image 
                source={{ uri: profileAvatar || 'https://picsum.photos' }} 
                style={styles.modalPreviewAvatarImage} 
              />
              <View style={styles.mediaSourceActionsColumn}>
                <TouchableOpacity style={styles.mediaActionBtn} onPress={handleTakePhoto}>
                  <Text style={styles.mediaActionBtnText}>📷 Tirar Foto / Câmera</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.mediaActionBtn, { backgroundColor: '#475569' }]} onPress={handlePickFromGallery}>
                  <Text style={styles.mediaActionBtnText}>🖼️ Abrir da Galeria</Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.formSectionFieldLabel}>Nome Completo:</Text>
            <TextInput
              style={styles.formTextInputField}
              value={profileName}
              onChangeText={setProfileName}
              placeholder="Digite seu nome completo"
            />

            <Text style={styles.formSectionFieldLabel}>Apelido (Exibido nas listagens/ranking):</Text>
            <TextInput
              style={styles.formTextInputField}
              value={profileNickname}
              onChangeText={setProfileNickname}
              placeholder="Como quer ser chamado no app"
            />

            <Text style={styles.formSectionFieldLabel}>Data de Nascimento:</Text>
            <TextInput
              style={styles.formTextInputField}
              value={profileBirthDate}
              onChangeText={handleBirthDateChange}
              placeholder="DD/MM/AAAA"
              keyboardType="numeric"
              maxLength={10}
            />

            <Text style={styles.formSectionFieldLabel}>Gênero / Sexo:</Text>
            <View style={styles.genderSelectionFlexRow}>
              <TouchableOpacity
                style={[styles.genderChoiceChip, profileGender === 'Masculino' && styles.genderChoiceChipActive]}
                onPress={() => setProfileGender('Masculino')}
              >
                <Text style={[styles.genderChoiceChipText, profileGender === 'Masculino' && styles.genderChoiceChipTextActive]}>Masculino</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.genderChoiceChip, profileGender === 'Feminino' && styles.genderChoiceChipActive]}
                onPress={() => setProfileGender('Feminino')}
              >
                <Text style={[styles.genderChoiceChipText, profileGender === 'Feminino' && styles.genderChoiceChipTextActive]}>Feminino</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity 
              style={styles.profileSubmitActionBtn} 
              onPress={handleSaveProfile}
              disabled={savingProfile}
            >
              <Text style={styles.profileSubmitActionBtnText}>
                {savingProfile ? 'A GUARDAR DADOS...' : 'GRAVAR PERFIL'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#f8fafc', paddingBottom: 100 },
  profileHeaderCard: { flexDirection: 'row', backgroundColor: '#1e3a8a', padding: 16, borderRadius: 12, marginBottom: 16, alignItems: 'center', gap: 14 },
  profileImageAvatar: { width: 75, height: 75, borderRadius: 38, backgroundColor: '#cbd5e1', borderWidth: 2, borderColor: '#f97316' },
  profileMetaInfo: { flex: 1, gap: 3 },
  athleteProfileName: { color: '#ffffff', fontSize: 16, fontWeight: 'bold' },
  athleteAgeLabel: { color: '#e2e8f0', fontSize: 12 },
  statusBadgeText: { color: '#ffffff', fontSize: 12 },
  statusHighlight: { color: '#22c55e', fontWeight: 'bold' },
  editProfileTriggerBtn: { backgroundColor: '#f97316', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, marginTop: 4, alignSelf: 'flex-start' },
  editProfileTriggerBtnText: { color: '#ffffff', fontSize: 11, fontWeight: 'bold' },
  leagueFilterSectionBox: { backgroundColor: '#ffffff', borderRadius: 10, borderWidth: 1, borderColor: '#cbd5e1', padding: 4, marginBottom: 16 },
  squareMedalDisplayCard: { backgroundColor: '#ffffff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#e2e8f0', marginBottom: 16, alignItems: 'center' },
  blockTitleHeader: { fontSize: 14, fontWeight: 'bold', color: '#1e3a8a', marginBottom: 12, alignSelf: 'flex-start' },
  medalsBadgeInlineRow: { flexDirection: 'row', width: '100%', justifyContent: 'space-around', borderBottomWidth: 1, borderBottomColor: '#f1f5f9', paddingBottom: 12 },
  medalItemCol: { alignItems: 'center', gap: 4 },
  medalBigEmoji: { fontSize: 26 },
  medalCounterText: { fontSize: 12, fontWeight: 'bold', color: '#334155' },
  quadGridDataWrapperRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 4, marginBottom: 16 },
  infoSquareDataBox: { flex: 1, backgroundColor: '#ffffff', borderRadius: 10, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e2e8f0', elevation: 1 },
  squareBigNumberValue: { fontSize: 22, fontWeight: 'bold', color: '#f97316', marginBottom: 2 },
  squareSubLabelLabel: { fontSize: 10, fontWeight: 'bold', color: '#1e3a8a', textAlign: 'center' },
  sectionCard: { backgroundColor: '#ffffff', padding: 16, borderRadius: 12, marginBottom: 16, borderWidth: 1, borderColor: '#e2e8f0' },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#1e3a8a', marginBottom: 8 },
  critText: { fontSize: 12, color: '#475569', marginBottom: 3 },
  rowJustify: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  addGoalBtn: { backgroundColor: '#1e3a8a', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4 },
  addGoalText: { color: '#ffffff', fontSize: 11, fontWeight: 'bold' },
  emptyText: { fontSize: 12, color: '#64748b', fontStyle: 'italic' },
  goalItem: { fontSize: 12, color: '#334155', marginBottom: 3 },
  pickerFieldLabelTitle: { fontSize: 12, fontWeight: 'bold', color: '#1e3a8a', marginBottom: 6, paddingHorizontal: 4 },
  leaguePickerTriggerBtn: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, paddingHorizontal: 12, height: 42, justifyContent: 'center' },
  leaguePickerTriggerBtnText: { fontSize: 13, fontWeight: 'bold', color: '#f97316' },
  modalOverlayBackground: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  leaguePickerModalContentCard: { backgroundColor: '#ffffff', width: '100%', maxWidth: 400, borderRadius: 12, padding: 16, elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4.65 },
  leaguePickerModalTitleHeader: { fontSize: 14, fontWeight: 'bold', color: '#1e3a8a', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingBottom: 8 },
  leagueOptionsListArea: { maxHeight: 250 },
  leagueOptionItemRow: { paddingVertical: 12, paddingHorizontal: 10, borderRadius: 6, marginBottom: 4 },
  leagueOptionItemRowActive: { backgroundColor: '#fff7ed' },
  leagueOptionItemText: { fontSize: 13, color: '#334155', fontWeight: '500' },
  leagueOptionItemTextActive: { color: '#ea580c', fontWeight: 'bold' },
  leaguePickerCancelBtn: { marginTop: 12, backgroundColor: '#cbd5e1', paddingVertical: 10, borderRadius: 6, alignItems: 'center' },
  leaguePickerCancelBtnText: { color: '#334155', fontSize: 13, fontWeight: 'bold' },
  modalFullWrapper: { flex: 1, backgroundColor: '#ffffff' },
  modalNavbarHeaderTop: { padding: 16, backgroundColor: '#1e3a8a', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalNavbarTitleText: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' },
  modalCloseTriggerBtn: { backgroundColor: '#dc2626', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  modalCloseTriggerBtnText: { color: '#ffffff', fontSize: 12, fontWeight: 'bold' },
  modalScrollBodyArea: { padding: 16, gap: 12 },
  formSectionFieldLabel: { fontSize: 13, fontWeight: 'bold', color: '#1e3a8a', marginBottom: 2 },
  formTextInputField: { backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 6, paddingHorizontal: 12, height: 42, fontSize: 14, color: '#0f172a', marginBottom: 4 },
  avatarMediaRowBox: { flexDirection: 'row', gap: 16, alignItems: 'center', backgroundColor: '#f8fafc', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#cbd5e1', marginBottom: 4 },
  modalPreviewAvatarImage: { width: 70, height: 70, borderRadius: 35, backgroundColor: '#cbd5e1' },
  mediaSourceActionsColumn: { flex: 1, gap: 8 },
  mediaActionBtn: { backgroundColor: '#f97316', paddingVertical: 8, borderRadius: 6, alignItems: 'center' },
  mediaActionBtnText: { color: '#ffffff', fontSize: 12, fontWeight: 'bold' },
  genderSelectionFlexRow: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  genderChoiceChip: { flex: 1, paddingVertical: 10, borderRadius: 6, alignItems: 'center', backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#cbd5e1' },
  genderChoiceChipActive: { backgroundColor: '#f97316', borderColor: '#f97316' },
  genderChoiceChipText: { color: '#475569', fontWeight: 'bold', fontSize: 13 },
  genderChoiceChipTextActive: { color: '#ffffff' },
  profileSubmitActionBtn: { backgroundColor: '#16a34a', paddingVertical: 14, borderRadius: 6, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  profileSubmitActionBtnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 14 }
});
