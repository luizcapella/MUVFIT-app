// src/screens/AdminScreen.js
import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Image, StyleSheet, Modal, TextInput } from 'react-native';
import { supabase } from '../../supabaseClient';
import ModalidadeRegras from '../components/ModalidadeRegras';
import ModalidadeRegrasKM from '../components/ModalidadeRegrasKM';
import ModalidadeRegrasTempo from '../components/ModalidadeRegrasTempo';
import ModalidadeRegrasPassos from '../components/ModalidadeRegrasPassos';
import AdminPontosManuais from '../components/AdminPontosManuais';
import AdminAprovacaoTreinos from '../components/AdminAprovacaoTreinos';
import AdminPrivilegiosMembros from '../components/AdminPrivilegiosMembros';

export default function AdminScreen({ pendingWorkouts, setPendingWorkouts, fetchDataFromSupabase, challenges, currentUser, profilesData, selectedLeagueFilter }) {

  // Controle Para a Aba de Aprovação de Treinos
  const [isAdminAprovacaoOpen, setIsAdminAprovacaoOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
const [rejectTargetWorkout, setRejectTargetWorkout] = useState(null);
const [rejectReason, setRejectReason] = useState('');
const [isSubmittingReject, setIsSubmittingReject] = useState(false);
  // Controle Para a Aba de Privilégios de Membros
  const [isPrivilegiosOpen, setIsPrivilegiosOpen] = useState(false);

  // 1. ESTADOS PARA CONTROLE VISUAL DA SANFONA E REQUISITOS
  const [isManagementOpen, setIsManagementOpen] = useState(false);
  const [leagueRequests, setLeagueRequests] = useState([]);
  const [challengeRequests, setChallengeRequests] = useState([]);
  const [leagueMembers, setLeagueMembers] = useState([]);
  const [profiles, setProfiles] = useState([]);
  // 🎯 Seletor exclusivo de liga dentro do Painel Admin
  const [adminLeagueId, setAdminLeagueId] = useState(null);
  const [isAdminLeaguePickerOpen, setIsAdminLeaguePickerOpen] = useState(false);
  const [adminMembershipLeagueIds, setAdminMembershipLeagueIds] = useState([]);

  // ⚙️ Estado para controlar a abertura da janela de regras da liga
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);
  // 📂 Estados de controle para o retângulo expansível de regras
  const [isRulesDropdownOpen, setIsRulesDropdownOpen] = useState(false);
  const [selectedRuleTab, setSelectedRuleTab] = useState('Base da Liga');
  // 📂 MEMÓRIA LOCAL: Configurações da Base da Liga
  const [leagueDuration, setLeagueDuration] = useState('SEMANAL'); // SEMANAL, MENSAL, ANUAL
  const [dailyPointsEnabled, setDailyPointsEnabled] = useState(false);
  const [dailyPointsMax, setDailyPointsMax] = useState('');

  // 🪨 BÔNUS: O Inquebrável
  const [bonusInquebravelEnabled, setBonusInquebravelEnabled] = useState(false);
  const [bonusInquebravelDays, setBonusInquebravelDays] = useState('');
  const [bonusInquebravelPoints, setBonusInquebravelPoints] = useState('');

  // ⏰ BÔNUS: O Desperta
  const [bonusDespertaEnabled, setBonusDespertaEnabled] = useState(false);
  const [bonusDespertaHour, setBonusDespertaHour] = useState('05');
  const [bonusDespertaMin, setBonusDespertaMin] = useState('00');
  const [bonusDespertaPoints, setBonusDespertaPoints] = useState('');

  // 🔒 TRAVA DE REPETIÇÃO DE MODALIDADE (LIMITES DA LIGA)
  const [travaRepeticaoEnabled, setTravaRepeticaoEnabled] = useState(false);
  const [travaRepeticaoMax, setTravaRepeticaoMax] = useState('1');

  // 📝 MURAL DE INSTRUÇÕES
  const [muralText, setMuralText] = useState('');
  // 🏋️ MEMÓRIA LOCAL: REGRAS DE MUSCULAÇÃO
  const [muscTempoMinEnabled, setMuscTempoMinEnabled] = useState(false);
  const [muscTempoMinMinutes, setMuscTempoMinMinutes] = useState('');
  const [muscTempoMinPoints, setMuscTempoMinPoints] = useState('');
  const [muscStepEnabled, setMuscStepEnabled] = useState(false);
  const [muscStepsList, setMuscStepsList] = useState([{ id: 1, type: 'Entre', t1: '', t2: '', pts: '' }]);

  // 🤸 MEMÓRIA LOCAL: REGRAS DE CROSSFIT / FUNCIONAL
  const [crossTempoMinEnabled, setCrossTempoMinEnabled] = useState(false);
  const [crossTempoMinMinutes, setCrossTempoMinMinutes] = useState('');
  const [crossTempoMinPoints, setCrossTempoMinPoints] = useState('');
  const [crossStepEnabled, setCrossStepEnabled] = useState(false);
  const [crossStepsList, setCrossStepsList] = useState([{ id: 1, type: 'Entre', t1: '', t2: '', pts: '' }]);

  // 🫀 MEMÓRIA LOCAL: REGRAS DE AERÓBICO
  const [aeroTempoMinEnabled, setAeroTempoMinEnabled] = useState(false);
  const [aeroTempoMinMinutes, setAeroTempoMinMinutes] = useState('');
  const [aeroTempoMinPoints, setAeroTempoMinPoints] = useState('');
  const [aeroStepEnabled, setAeroStepEnabled] = useState(false);
  const [aeroStepsList, setAeroStepsList] = useState([{ id: 1, type: 'Entre', t1: '', t2: '', pts: '' }]);
  // 🏃 MEMÓRIA LOCAL: REGRAS DE CORRIDA
  const [corrTempoMinEnabled, setCorrTempoMinEnabled] = useState(false);
  const [corrTempoMinMinutes, setCorrTempoMinMinutes] = useState('');
  const [corrTempoMinPoints, setCorrTempoMinPoints] = useState('');
  const [corrStepTempoEnabled, setCorrStepTempoEnabled] = useState(false);
  const [corrTimeStepsList, setCorrTimeStepsList] = useState([{ id: 1, type: 'Entre', t1: '', t2: '', pts: '' }]);
  const [corrKmMinEnabled, setCorrKmMinEnabled] = useState(false);
  const [corrKmMinDistance, setCorrKmMinDistance] = useState('');
  const [corrKmMinPoints, setCorrKmMinPoints] = useState('');
  const [corrStepKmEnabled, setCorrStepKmEnabled] = useState(false);
  const [corrKmStepsList, setCorrKmStepsList] = useState([{ id: 1, type: 'Entre', k1: '', k2: '', pts: '' }]);

  // 🚶 MEMÓRIA LOCAL: REGRAS DE CAMINHADA
  const [camiTempoMinEnabled, setCamiTempoMinEnabled] = useState(false);
  const [camiTempoMinMinutes, setCamiTempoMinMinutes] = useState('');
  const [camiTempoMinPoints, setCamiTempoMinPoints] = useState('');
  const [camiStepTempoEnabled, setCamiStepTempoEnabled] = useState(false);
  const [camiTimeStepsList, setCamiTimeStepsList] = useState([{ id: 1, type: 'Entre', t1: '', t2: '', pts: '' }]);
  const [camiKmMinEnabled, setCamiKmMinEnabled] = useState(false);
  const [camiKmMinDistance, setCamiKmMinDistance] = useState('');
  const [camiKmMinPoints, setCamiKmMinPoints] = useState('');
  const [camiStepKmEnabled, setCamiStepKmEnabled] = useState(false);
  const [camiKmStepsList, setCamiKmStepsList] = useState([{ id: 1, type: 'Entre', k1: '', k2: '', pts: '' }]);

  // 🚴 MEMÓRIA LOCAL: REGRAS DE BIKE
  const [bikeTempoMinEnabled, setBikeTempoMinEnabled] = useState(false);
  const [bikeTempoMinMinutes, setBikeTempoMinMinutes] = useState('');
  const [bikeTempoMinPoints, setBikeTempoMinPoints] = useState('');
  const [bikeStepTempoEnabled, setBikeStepTempoEnabled] = useState(false);
  const [bikeTimeStepsList, setBikeTimeStepsList] = useState([{ id: 1, type: 'Entre', t1: '', t2: '', pts: '' }]);
  const [bikeKmMinEnabled, setBikeKmMinEnabled] = useState(false);
  const [bikeKmMinDistance, setBikeKmMinDistance] = useState('');
  const [bikeKmMinPoints, setBikeKmMinPoints] = useState('');
  const [bikeStepKmEnabled, setBikeStepKmEnabled] = useState(false);
  const [bikeKmStepsList, setBikeKmStepsList] = useState([{ id: 1, type: 'Entre', k1: '', k2: '', pts: '' }]);

  // 🏆 ESTADOS DOS CRITÉRIOS DE DESEMPATE
  const [bancoDesempateEnabled, setBancoDesempateEnabled] = useState(false);
  const [bancoDesempateOrdem, setBancoDesempateOrdem] = useState('1º');

  const [passosDesempateEnabled, setPassosDesempateEnabled] = useState(false);
  const [passosDesempateOrdem, setPassosDesempateOrdem] = useState('2º');

  const [kmDesempateEnabled, setKmDesempateEnabled] = useState(false);
  const [kmDesempateOrdem, setKmDesempateOrdem] = useState('3º');

  const [tempoDesempateEnabled, setTempoDesempateEnabled] = useState(false);
  const [tempoDesempateOrdem, setTempoDesempateOrdem] = useState('4º');
  // 🥋 MEMÓRIA LOCAL: REGRAS DE LUTAS / ESPORTES INDIVIDUAIS
  const [lutasTempoMinEnabled, setLutasTempoMinEnabled] = useState(false);
  const [lutasTempoMinMinutes, setLutasTempoMinMinutes] = useState('');
  const [lutasTempoMinPoints, setLutasTempoMinPoints] = useState('');

  // ⚽ MEMÓRIA LOCAL: REGRAS DE ESPORTES COLETIVOS
  const [coletivosTempoMinEnabled, setColetivosTempoMinEnabled] = useState(false);
  const [coletivosTempoMinMinutes, setColetivosTempoMinMinutes] = useState('');
  const [coletivosTempoMinPoints, setColetivosTempoMinPoints] = useState('');

  // 👣 MEMÓRIA LOCAL: REGRAS DE PASSOS DIÁRIOS
  const [passosMultEnabled, setPassosMultEnabled] = useState(false);
  const [passosMultValue, setPassosMultValue] = useState('0.1');

  // ➕ MEMÓRIA LOCAL: ADICIONAR PONTOS MANUALMENTE
  const [isAdminManualPointsOpen, setIsAdminManualPointsOpen] = useState(false);
  const [manualLigaSelecionada, setManualLigaSelecionada] = useState(null);
  const [manualAtletaSelecionado, setManualAtletaSelecionado] = useState(null);
  const [manualModalidade, setManualModalidade] = useState(null);
  const [manualData, setManualData] = useState(new Date().toISOString().split('T')[0]);
  const [manualTempo, setManualTempo] = useState('');
  const [manualDistancia, setManualDistancia] = useState('');
  const [manualPontos, setManualPontos] = useState('');
  const [manualBonusInquebravel, setManualBonusInquebravel] = useState(false);
  const [manualBonusDesperta, setManualBonusDesperta] = useState(false);

  // Controles de abertura dos dropdowns internos de seleção
  const [openManualDropdown, setOpenManualDropdown] = useState(null); // 'liga', 'atleta', 'modalidade'

  // 🟠 CONTROLE MESTRE: Habilitar/Desabilitar atividades no desafio
  const [enabledActivities, setEnabledActivities] = useState({
    'Musculação': true,
    'Crossfit': true,
    'Aeróbico': true,
    'Corrida': true,
    'Caminhada': true,
    'Bike': true,
    'Lutas': true,
    'Esportes Coletivos': true,
    'Passos Diários': true
  });

  // Controle para saber qual seletor ordinal (1º a 4º) está aberto no momento
  const [openOrdinalDropdown, setOpenOrdinalDropdown] = useState(null); // 'banco', 'passos', 'km', 'tempo'

  const currentUserId = currentUser?.id ? String(currentUser.id) : null;

  useEffect(() => {
    let active = true;
    const loadAdminMembershipLeagues = async () => {
      if (!currentUserId) {
        if (active) setAdminMembershipLeagueIds([]);
        return;
      }
      const { data, error } = await supabase
        .from('league_memberships')
        .select('league_id')
        .eq('user_id', currentUserId)
        .eq('is_admin', true);

      if (!active || error) return;
      const ids = (data || []).map((row) => String(row.league_id));
      setAdminMembershipLeagueIds(ids);
    };
    loadAdminMembershipLeagues();
    return () => {
      active = false;
    };
  }, [currentUserId]);

  const adminChallenges = React.useMemo(() => {
    if (!currentUserId || !Array.isArray(challenges)) return [];
    return challenges.filter((league) => {
      const ownerId = league?.creator_id || league?.created_by || league?.owner_id || league?.user_id;
      const isCreator = ownerId && String(ownerId) === currentUserId;
      const isPrivilegedAdmin = adminMembershipLeagueIds.includes(String(league?.id));
      return Boolean(isCreator || isPrivilegedAdmin);
    });
  }, [challenges, currentUserId, adminMembershipLeagueIds]);

  // Define automaticamente a primeira liga administrável disponível
  useEffect(() => {
    if (adminChallenges.length === 0) {
      if (adminLeagueId !== null) setAdminLeagueId(null);
      return;
    }
    const stillAllowed = adminChallenges.some(c => String(c.id) === String(adminLeagueId));
    if (!adminLeagueId || !stillAllowed) {
      setAdminLeagueId(adminChallenges[0].id);
    }
  }, [adminChallenges, adminLeagueId]);

  const currentAdminLeague = adminChallenges?.find(c => String(c.id) === String(adminLeagueId)) || null;
  const currentAdminLeagueLabel = currentAdminLeague?.title || currentAdminLeague?.name || 'Selecione uma liga';

  useEffect(() => {
    if (currentAdminLeague) {
      setManualLigaSelecionada(currentAdminLeague);
      setManualAtletaSelecionado(null);
    }
  }, [currentAdminLeague]);

  // 💾 SALVA TODAS AS REGRAS DA LIGA SELECIONADA NO SUPABASE
  async function handleSaveLeagueRules() {
    if (!adminLeagueId) {
      alert('Selecione uma liga primeiro!');
      return;
    }

    const rulesPayload = {
      base: {
        leagueDuration,
        dailyPointsEnabled,
        dailyPointsMax,
        bonusInquebravelEnabled,
        bonusInquebravelDays,
        bonusInquebravelPoints,
        bonusDespertaEnabled,
        bonusDespertaHour,
        bonusDespertaMin,
        bonusDespertaPoints,
        travaRepeticaoEnabled,
        travaRepeticaoMax,
        muralText,
        desempates: {
          banco: { enabled: bancoDesempateEnabled, ordem: bancoDesempateOrdem },
          passos: { enabled: passosDesempateEnabled, ordem: passosDesempateOrdem },
          km: { enabled: kmDesempateEnabled, ordem: kmDesempateOrdem },
          tempo: { enabled: tempoDesempateEnabled, ordem: tempoDesempateOrdem }
        }
      },
      enabledActivities,
      modalidades: {
        Musculacao: { muscTempoMinEnabled, muscTempoMinMinutes, muscTempoMinPoints, muscStepEnabled, muscStepsList },
        Crossfit: { crossTempoMinEnabled, crossTempoMinMinutes, crossTempoMinPoints, crossStepEnabled, crossStepsList },
        Aerobico: { aeroTempoMinEnabled, aeroTempoMinMinutes, aeroTempoMinPoints, aeroStepEnabled, aeroStepsList },
        Corrida: { corrTempoMinEnabled, corrTempoMinMinutes, corrTempoMinPoints, corrStepTempoEnabled, corrTimeStepsList, corrKmMinEnabled, corrKmMinDistance, corrKmMinPoints, corrStepKmEnabled, corrKmStepsList },
        Caminhada: { camiTempoMinEnabled, camiTempoMinMinutes, camiTempoMinPoints, camiStepTempoEnabled, camiTimeStepsList, camiKmMinEnabled, camiKmMinDistance, camiKmMinPoints, camiStepKmEnabled, camiKmStepsList },
        Bike: { bikeTempoMinEnabled, bikeTempoMinMinutes, bikeTempoMinPoints, bikeStepTempoEnabled, bikeTimeStepsList, bikeKmMinEnabled, bikeKmMinDistance, bikeKmMinPoints, bikeStepKmEnabled, bikeKmStepsList },
        Lutas: { lutasTempoMinEnabled, lutasTempoMinMinutes, lutasTempoMinPoints },
        EsportesColetivos: { coletivosTempoMinEnabled, coletivosTempoMinMinutes, coletivosTempoMinPoints },
        PassosDiarios: { passosMultEnabled, passosMultValue }
      }
    };

    try {
      const { error } = await supabase
        .from('challenges_v2')
        .update({ rules: rulesPayload })
        .eq('id', adminLeagueId);

      if (error) throw error;
      alert('Sucesso! Todas as regras foram salvas para esta liga.');
      if (fetchDataFromSupabase) await fetchDataFromSupabase();
    } catch (err) {
      alert('Erro ao salvar regras: ' + err.message);
    }
  }

  // 📂 CARREGA AS REGRAS SALVAS SEMPRE QUE TROCAR DE LIGA NO SELETOR
  useEffect(() => {
    const r = currentAdminLeague?.rules;
    if (!r) return;

    if (r.base) {
      if (r.base.leagueDuration) setLeagueDuration(r.base.leagueDuration);
      setDailyPointsEnabled(!!r.base.dailyPointsEnabled);
      setDailyPointsMax(r.base.dailyPointsMax || '');
      setBonusInquebravelEnabled(!!r.base.bonusInquebravelEnabled);
      setBonusInquebravelDays(r.base.bonusInquebravelDays || '');
      setBonusInquebravelPoints(r.base.bonusInquebravelPoints || '');
      setBonusDespertaEnabled(!!r.base.bonusDespertaEnabled);
      setBonusDespertaHour(r.base.bonusDespertaHour || '05');
      setBonusDespertaMin(r.base.bonusDespertaMin || '00');
      setBonusDespertaPoints(r.base.bonusDespertaPoints || '');
      setTravaRepeticaoEnabled(!!r.base.travaRepeticaoEnabled);
      setTravaRepeticaoMax(r.base.travaRepeticaoMax || '1');
      setMuralText(r.base.muralText || '');

      if (r.base.desempates) {
        if (r.base.desempates.banco) {
          setBancoDesempateEnabled(!!r.base.desempates.banco.enabled);
          setBancoDesempateOrdem(r.base.desempates.banco.ordem || '1º');
        }
        if (r.base.desempates.passos) {
          setPassosDesempateEnabled(!!r.base.desempates.passos.enabled);
          setPassosDesempateOrdem(r.base.desempates.passos.ordem || '2º');
        }
        if (r.base.desempates.km) {
          setKmDesempateEnabled(!!r.base.desempates.km.enabled);
          setKmDesempateOrdem(r.base.desempates.km.ordem || '3º');
        }
        if (r.base.desempates.tempo) {
          setTempoDesempateEnabled(!!r.base.desempates.tempo.enabled);
          setTempoDesempateOrdem(r.base.desempates.tempo.ordem || '4º');
        }
      }
    }

    if (r.enabledActivities) {
      setEnabledActivities(prev => ({ ...prev, ...r.enabledActivities }));
    }

    if (r.modalidades) {
      const m = r.modalidades;
      if (m.Musculacao) {
        setMuscTempoMinEnabled(!!m.Musculacao.muscTempoMinEnabled);
        setMuscTempoMinMinutes(m.Musculacao.muscTempoMinMinutes || '');
        setMuscTempoMinPoints(m.Musculacao.muscTempoMinPoints || '');
        setMuscStepEnabled(!!m.Musculacao.muscStepEnabled);
        if (Array.isArray(m.Musculacao.muscStepsList)) setMuscStepsList(m.Musculacao.muscStepsList);
      }
      if (m.Crossfit) {
        setCrossTempoMinEnabled(!!m.Crossfit.crossTempoMinEnabled);
        setCrossTempoMinMinutes(m.Crossfit.crossTempoMinMinutes || '');
        setCrossTempoMinPoints(m.Crossfit.crossTempoMinPoints || '');
        setCrossStepEnabled(!!m.Crossfit.crossStepEnabled);
        if (Array.isArray(m.Crossfit.crossStepsList)) setCrossStepsList(m.Crossfit.crossStepsList);
      }
      if (m.Aerobico) {
        setAeroTempoMinEnabled(!!m.Aerobico.aeroTempoMinEnabled);
        setAeroTempoMinMinutes(m.Aerobico.aeroTempoMinMinutes || '');
        setAeroTempoMinPoints(m.Aerobico.aeroTempoMinPoints || '');
        setAeroStepEnabled(!!m.Aerobico.aeroStepEnabled);
        if (Array.isArray(m.Aerobico.aeroStepsList)) setAeroStepsList(m.Aerobico.aeroStepsList);
      }
      if (m.Corrida) {
        setCorrTempoMinEnabled(!!m.Corrida.corrTempoMinEnabled);
        setCorrTempoMinMinutes(m.Corrida.corrTempoMinMinutes || '');
        setCorrTempoMinPoints(m.Corrida.corrTempoMinPoints || '');
        setCorrStepTempoEnabled(!!m.Corrida.corrStepTempoEnabled);
        if (Array.isArray(m.Corrida.corrTimeStepsList)) setCorrTimeStepsList(m.Corrida.corrTimeStepsList);
        setCorrKmMinEnabled(!!m.Corrida.corrKmMinEnabled);
        setCorrKmMinDistance(m.Corrida.corrKmMinDistance || '');
        setCorrKmMinPoints(m.Corrida.corrKmMinPoints || '');
        setCorrStepKmEnabled(!!m.Corrida.corrStepKmEnabled);
        if (Array.isArray(m.Corrida.corrKmStepsList)) setCorrKmStepsList(m.Corrida.corrKmStepsList);
      }
      if (m.Caminhada) {
        setCamiTempoMinEnabled(!!m.Caminhada.camiTempoMinEnabled);
        setCamiTempoMinMinutes(m.Caminhada.camiTempoMinMinutes || '');
        setCamiTempoMinPoints(m.Caminhada.camiTempoMinPoints || '');
        setCamiStepTempoEnabled(!!m.Caminhada.camiStepTempoEnabled);
        if (Array.isArray(m.Caminhada.camiTimeStepsList)) setCamiTimeStepsList(m.Caminhada.camiTimeStepsList);
        setCamiKmMinEnabled(!!m.Caminhada.camiKmMinEnabled);
        setCamiKmMinDistance(m.Caminhada.camiKmMinDistance || '');
        setCamiKmMinPoints(m.Caminhada.camiKmMinPoints || '');
        setCamiStepKmEnabled(!!m.Caminhada.camiStepKmEnabled);
        if (Array.isArray(m.Caminhada.camiKmStepsList)) setCamiKmStepsList(m.Caminhada.camiKmStepsList);
      }
      if (m.Bike) {
        setBikeTempoMinEnabled(!!m.Bike.bikeTempoMinEnabled);
        setBikeTempoMinMinutes(m.Bike.bikeTempoMinMinutes || '');
        setBikeTempoMinPoints(m.Bike.bikeTempoMinPoints || '');
        setBikeStepTempoEnabled(!!m.Bike.bikeStepTempoEnabled);
        if (Array.isArray(m.Bike.bikeTimeStepsList)) setBikeTimeStepsList(m.Bike.bikeTimeStepsList);
        setBikeKmMinEnabled(!!m.Bike.bikeKmMinEnabled);
        setBikeKmMinDistance(m.Bike.bikeKmMinDistance || '');
        setBikeKmMinPoints(m.Bike.bikeKmMinPoints || '');
        setBikeStepKmEnabled(!!m.Bike.bikeStepKmEnabled);
        if (Array.isArray(m.Bike.bikeKmStepsList)) setBikeKmStepsList(m.Bike.bikeKmStepsList);
      }
      if (m.Lutas) {
        setLutasTempoMinEnabled(!!m.Lutas.lutasTempoMinEnabled);
        setLutasTempoMinMinutes(m.Lutas.lutasTempoMinMinutes || '');
        setLutasTempoMinPoints(m.Lutas.lutasTempoMinPoints || '');
      }
      if (m.EsportesColetivos) {
        setColetivosTempoMinEnabled(!!m.EsportesColetivos.coletivosTempoMinEnabled);
        setColetivosTempoMinMinutes(m.EsportesColetivos.coletivosTempoMinMinutes || '');
        setColetivosTempoMinPoints(m.EsportesColetivos.coletivosTempoMinPoints || '');
      }
      if (m.PassosDiarios) {
        setPassosMultEnabled(!!m.PassosDiarios.passosMultEnabled);
        setPassosMultValue(m.PassosDiarios.passosMultValue || '0.1');
      }
    }
  }, [adminLeagueId, currentAdminLeague]);

  // ⚽ FUNÇÃO INTELIGENTE: REORDENAMENTO DE CRITÉRIOS SEM DUPLICAR (DANÇA DAS CADEIRAS)
  const handleMudarOrdem = (criterioId, novaOrdem) => {
    const ordensAtuais = {
      banco: bancoDesempateOrdem,
      passos: passosDesempateOrdem,
      km: kmDesempateOrdem,
      tempo: tempoDesempateOrdem
    };

    const donoAntigoId = Object.keys(ordensAtuais).find(key => ordensAtuais[key] === novaOrdem);

    if (donoAntigoId && donoAntigoId !== criterioId) {
      const ordemAtualDoClicado = ordensAtuais[criterioId];
      if (donoAntigoId === 'banco') setBancoDesempateOrdem(ordemAtualDoClicado);
      if (donoAntigoId === 'passos') setPassosDesempateOrdem(ordemAtualDoClicado);
      if (donoAntigoId === 'km') setKmDesempateOrdem(ordemAtualDoClicado);
      if (donoAntigoId === 'tempo') setTempoDesempateOrdem(ordemAtualDoClicado);
    }

    if (criterioId === 'banco') setBancoDesempateOrdem(novaOrdem);
    if (criterioId === 'passos') setPassosDesempateOrdem(novaOrdem);
    if (criterioId === 'km') setKmDesempateOrdem(novaOrdem);
    if (criterioId === 'tempo') setTempoDesempateOrdem(novaOrdem);
  };

  // ⚙️ Função auxiliar para agrupar as variáveis das modalidades
  const getModalidadeStates = () => {
    const isMusc = selectedRuleTab === 'Musculação';
    const isCross = selectedRuleTab === 'Crossfit';
    return {
      tempoMinEnabled: isMusc ? muscTempoMinEnabled : (isCross ? crossTempoMinEnabled : aeroTempoMinEnabled),
      setTempoMinEnabled: isMusc ? setMuscTempoMinEnabled : (isCross ? setCrossTempoMinEnabled : setAeroTempoMinEnabled),
      tempoMinMinutes: isMusc ? muscTempoMinMinutes : (isCross ? crossTempoMinMinutes : aeroTempoMinMinutes),
      setTempoMinMinutes: isMusc ? setMuscTempoMinMinutes : (isCross ? setCrossTempoMinMinutes : setAeroTempoMinMinutes),
      tempoMinPoints: isMusc ? muscTempoMinPoints : (isCross ? crossTempoMinPoints : aeroTempoMinPoints),
      setTempoMinPoints: isMusc ? setMuscTempoMinPoints : (isCross ? setCrossTempoMinPoints : setAeroTempoMinPoints),
      stepEnabled: isMusc ? muscStepEnabled : (isCross ? crossStepEnabled : aeroStepEnabled),
      setStepEnabled: isMusc ? setMuscStepEnabled : (isCross ? setCrossStepEnabled : setAeroStepEnabled),
      stepsList: isMusc ? muscStepsList : (isCross ? crossStepsList : aeroStepsList),
      setStepsList: isMusc ? setMuscStepsList : (isCross ? setCrossStepsList : setAeroStepsList)
    };
  };

  // ⚙️ Função auxiliar para agrupar as variáveis das modalidades baseadas em KM
  const getModalidadeKmStates = () => {
    const isCorr = selectedRuleTab === 'Corrida';
    const isCami = selectedRuleTab === 'Caminhada';
    return {
      tempoMinEnabled: isCorr ? corrTempoMinEnabled : (isCami ? camiTempoMinEnabled : bikeTempoMinEnabled),
      setTempoMinEnabled: isCorr ? setCorrTempoMinEnabled : (isCami ? setCamiTempoMinEnabled : setBikeTempoMinEnabled),
      tempoMinMinutes: isCorr ? corrTempoMinMinutes : (isCami ? camiTempoMinMinutes : bikeTempoMinMinutes),
      setTempoMinMinutes: isCorr ? setCorrTempoMinMinutes : (isCami ? setCamiTempoMinMinutes : setBikeTempoMinMinutes),
      tempoMinPoints: isCorr ? corrTempoMinPoints : (isCami ? camiTempoMinPoints : bikeTempoMinPoints),
      setTempoMinPoints: isCorr ? setCorrTempoMinPoints : (isCami ? setCamiTempoMinPoints : setBikeTempoMinPoints),
      stepTempoEnabled: isCorr ? corrStepTempoEnabled : (isCami ? camiStepTempoEnabled : bikeStepTempoEnabled),
      setStepTempoEnabled: isCorr ? setCorrStepTempoEnabled : (isCami ? setCamiStepTempoEnabled : setBikeStepTempoEnabled),
      timeStepsList: isCorr ? corrTimeStepsList : (isCami ? camiTimeStepsList : bikeTimeStepsList),
      setTimeStepsList: isCorr ? setCorrTimeStepsList : (isCami ? setCamiTimeStepsList : setBikeTimeStepsList),
      kmMinEnabled: isCorr ? corrKmMinEnabled : (isCami ? camiKmMinEnabled : bikeKmMinEnabled),
      setKmMinEnabled: isCorr ? setCorrKmMinEnabled : (isCami ? setCamiKmMinEnabled : setBikeKmMinEnabled),
      kmMinDistance: isCorr ? corrKmMinDistance : (isCami ? camiKmMinDistance : bikeKmMinDistance),
      setKmMinDistance: isCorr ? setCorrKmMinDistance : (isCami ? setCamiKmMinDistance : setBikeKmMinDistance),
      kmMinPoints: isCorr ? corrKmMinPoints : (isCami ? camiKmMinPoints : bikeKmMinPoints),
      setKmMinPoints: isCorr ? setCorrKmMinPoints : (isCami ? setCamiKmMinPoints : setBikeKmMinPoints),
      stepKmEnabled: isCorr ? corrStepKmEnabled : (isCami ? camiStepKmEnabled : bikeStepKmEnabled),
      setStepKmEnabled: isCorr ? setCorrStepKmEnabled : (isCami ? setCamiStepKmEnabled : setBikeStepKmEnabled),
      kmStepsList: isCorr ? corrKmStepsList : (isCami ? camiKmStepsList : bikeKmStepsList),
      setKmStepsList: isCorr ? setCorrKmStepsList : (isCami ? setCamiKmStepsList : setBikeKmStepsList)
    };
  };

  // ⚙️ Função auxiliar para agrupar as variáveis das modalidades baseadas apenas em Tempo
  const getModalidadeTempoStates = () => {
    const isLutas = selectedRuleTab === 'Lutas';
    return {
      tempoMinEnabled: isLutas ? lutasTempoMinEnabled : coletivosTempoMinEnabled,
      setTempoMinEnabled: isLutas ? setLutasTempoMinEnabled : setColetivosTempoMinEnabled,
      tempoMinMinutes: isLutas ? lutasTempoMinMinutes : coletivosTempoMinMinutes,
      setTempoMinMinutes: isLutas ? setLutasTempoMinMinutes : setColetivosTempoMinMinutes,
      tempoMinPoints: isLutas ? lutasTempoMinPoints : coletivosTempoMinPoints,
      setTempoMinPoints: isLutas ? setLutasTempoMinPoints : setColetivosTempoMinPoints
    };
  };

  // ⚙️ Função auxiliar para agrupar as variáveis de Adição Manual de Pontos
  const getAdminManualPointsStates = () => {
    return {
      openManualDropdown,
      setOpenManualDropdown,
      manualLigaSelecionada,
      setManualLigaSelecionada,
      manualAtletaSelecionado,
      setManualAtletaSelecionado,
      manualModalidade,
      setManualModalidade,
      manualData,
      setManualData,
      manualTempo,
      setManualTempo,
      manualDistancia,
      setManualDistancia,
      manualPontos,
      setManualPontos,
      manualBonusInquebravel,
      setManualBonusInquebravel,
      manualBonusDesperta,
      setManualBonusDesperta
    };
  };

  // ⚙️ Função auxiliar para agrupar as variáveis da modalidade de Passos Diários
  const getModalidadePassosStates = () => {
    return {
      passosMultEnabled,
      setPassosMultEnabled,
      passosMultValue,
      setPassosMultValue
    };
  };

  // 2. FUNÇÃO EFEITO: CARREGA OS DADOS DA LIGA SELECIONADA NO SELETOR DO ADMIN
  useEffect(() => {
    if (adminLeagueId) {
      loadManagementData();
    }
  }, [adminLeagueId, currentUser?.id]);

  async function loadManagementData() {
    const currentLeagueId = adminLeagueId;
    if (!currentLeagueId) return;

    try {
      const { data: profsData } = await supabase.from('profiles').select('*');
      if (profsData) setProfiles(profsData);

      const { data: reqData } = await supabase
        .from('league_memberships')
        .select('*')
        .in('status', ['MEMBRO PENDENTE', 'Aguardando Aprovação do Admin'])
        .eq('league_id', currentLeagueId);
      if (reqData) setLeagueRequests(reqData);

      const { data: chalData } = await supabase
        .from('challenge_applications')
        .select('*')
        .eq('status', 'Pendente')
        .eq('league_id', currentLeagueId);
      if (chalData) setChallengeRequests(chalData);

      const { data: memData } = await supabase
        .from('league_memberships')
        .select('*')
        .in('status', ['TELESPECTADOR', 'ATLETA PENDENTE', 'ATLETA ATIVO'])
        .eq('league_id', currentLeagueId);
      if (memData) setLeagueMembers(memData);

    } catch (err) {
      console.log('Erro ao carregar dados de gerência por liga:', err);
    }
  }

  // Função para o Admin rebaixar um Atleta Ativo para Telespectador (mantendo-o na liga)
  async function handleDemoteToSpectator(memberUserId, membershipId) {
    if (memberUserId === currentUser?.id) {
      alert("Você não pode alterar seu próprio status por aqui.");
      return;
    }
    const confirmDemote = window.confirm("Deseja remover este atleta do desafio e torná-lo apenas Telespectador?");
    if (!confirmDemote) return;

    try {
      const { error } = await supabase
        .from('league_memberships')
        .update({ status: 'TELESPECTADOR' })
        .eq('id', membershipId);
      if (error) throw error;

      alert("Membro agora é TELESPECTADOR na liga.");
      await loadManagementData();
      if (fetchDataFromSupabase) await fetchDataFromSupabase();
    } catch (err) {
      alert("Erro ao alterar status do membro: " + err.message);
    }
  }

  // ITEM 3: Função para remover permanentemente um membro da liga com trava de segurança anti auto-remoção
  async function handleRemoveMember(memberUserId, membershipId) {
    if (memberUserId === currentUser?.id) {
      alert("Você não pode remover a si mesmo! ❌");
      return;
    }

    const confirmDelete = window.confirm("Tem certeza que deseja remover este membro permanentemente da Liga?");
    if (!confirmDelete) return;

    try {
      const { error: memError } = await supabase
        .from('league_memberships')
        .delete()
        .eq('id', membershipId);

      if (memError) throw memError;

      await supabase
        .from('challenge_applications')
        .delete()
        .eq('user_id', memberUserId);

      alert("Membro removido da liga com sucesso! 👤❌");
      await loadManagementData();
    } catch (err) {
      alert("Erro ao remover membro: " + err.message);
    }
  }

  // 3. DECISÃO: ADMINISTRADOR ACEITA OU REJEITA MEMBRO NA LIGA (Aba A)
  async function handleLeagueDecision(requestId, userId, leagueId, accept) {
    try {
      if (accept) {
        const { error } = await supabase
          .from('league_memberships')
          .update({ status: 'TELESPECTADOR' })
          .eq('id', requestId);

        if (error) throw error;
        alert('Usuário aceito como TELESPECTADOR 👀 com sucesso!');
      } else {
        const { error } = await supabase
          .from('league_memberships')
          .delete()
          .eq('id', requestId);

        if (error) throw error;
        alert('Solicitação de entrada na liga recusada.');
      }
      await loadManagementData();
      if (fetchDataFromSupabase) await fetchDataFromSupabase();
    } catch (err) {
      alert('Erro ao processar decisão da liga: ' + err.message);
    }
  }

  // 4. DECISÃO: ADMINISTRADOR ACEITA OU RECUSA ATLETA NO DESAFIO (Aba B)
  async function handleChallengeDecision(applicationId, userId, leagueId, accept) {
    try {
      if (accept) {
        await supabase.from('challenge_applications').update({ status: 'Aceito' }).eq('id', applicationId);
        await supabase.from('league_memberships').update({ status: 'ATLETA ATIVO' }).eq('league_id', leagueId).eq('user_id', userId);
        alert('Atleta aprovado com sucesso! Agora ele é um ATLETA ATIVO ⚡');
      } else {
        await supabase.from('challenge_applications').update({ status: 'Recusado' }).eq('id', applicationId);
        await supabase.from('league_memberships').update({ status: 'TELESPECTADOR' }).eq('league_id', leagueId).eq('user_id', userId);
        alert('Inscrição no desafio recusada.');
      }
      await loadManagementData();
      if (fetchDataFromSupabase) await fetchDataFromSupabase();
    } catch (err) {
      alert('Erro ao processar decisão do desafio: ' + err.message);
    }
  }
  async function handleConfirmRejectWorkout() {
    if (!rejectTargetWorkout) return;
    const reason = rejectReason.trim().slice(0, 250);
    if (!reason) {
      alert('Informe uma justificativa (até 250 caracteres) para rejeitar o treino.');
      return;
    }

    setIsSubmittingReject(true);
    try {
      const workout = rejectTargetWorkout;
      const { error } = await supabase
        .from('pending_workouts')
        .update({ status: 'rejected' })
        .eq('id', workout.id);

      if (error) {
        alert('Erro ao rejeitar treino: ' + error.message);
        return;
      }

      const leagueObj = (challenges || []).find(
        (c) => String(c.id) === String(workout.challenge_id || adminLeagueId || '')
      );
      const leagueName = leagueObj?.title || leagueObj?.name || 'Liga';
      const activityName = workout.activity || 'Treino';
      const dateLabel = workout.date || '';
      const timeLabel = workout.start_time
        ? `${workout.start_time}${workout.end_time ? `–${workout.end_time}` : ''}`
        : '';

      const fotosEvidencia = [
        workout.evidence_url,
        workout.evidence_url_2,
        workout.evidence_url_3,
        workout.foto1,
        workout.foto2,
        workout.foto3,
      ].filter(Boolean);

      try {
              const { error: notifError } = await supabase.from('notifications').insert([{
          user_id: workout.user_id,
          type: 'workout_rejected',
          title: 'Treino Rejeitado',
          message: `${leagueName} • ${activityName}${dateLabel ? ` (${dateLabel}${timeLabel ? ` ${timeLabel}` : ''})` : ''} — Motivo: ${reason}`,
          league_id: String(workout.challenge_id || adminLeagueId || ''),
          league_name: leagueName,
          workout_id: String(workout.id),
          workout_snapshot: {
            activity: activityName,
            date: dateLabel,
            start_time: workout.start_time || '',
            end_time: workout.end_time || '',
            duration_minutes: Number(workout.duration_minutes) || 0,
            km_distance: Number(workout.km_distance) || 0,
            caption: workout.caption || '',
            rejection_reason: reason,
            evidence_url: workout.evidence_url || null,
            evidence_url_2: workout.evidence_url_2 || workout.foto1 || null,
            evidence_url_3: workout.evidence_url_3 || workout.foto2 || null,
            all_photos: fotosEvidencia,
          },
          is_read: false,
          dismissed: false,
        }]);
              if (notifError) {
        alert('Erro ao salvar notificação: ' + notifError.message);
        console.log('notifError:', notifError);
      }
      } catch (notifErr) {
        console.log('Falha isolada ao criar notificação de rejeição:', notifErr);
      }

      if (setPendingWorkouts) {
        setPendingWorkouts(prev => prev.filter(w => w.id !== workout.id));
      }
      setIsRejectModalOpen(false);
      setRejectTargetWorkout(null);
      setRejectReason('');
      alert('Treino rejeitado e notificação enviada ao atleta.');
      if (fetchDataFromSupabase) await fetchDataFromSupabase();
    } finally {
      setIsSubmittingReject(false);
    }
  }
  // 5. MODERAÇÃO DE TREINOS: APROVA, ATUALIZA BANCO DE PONTOS E PUBLICA NO FEED
  async function handleModerateWorkout(workoutId, newStatus) {
    try {
      const workout = pendingWorkouts?.find(w => w.id === workoutId);

      const { error } = await supabase
        .from('pending_workouts')
        .update({ status: newStatus })
        .eq('id', workoutId);

      if (error) {
        alert('Erro ao atualizar status do treino: ' + error.message);
        return;
      }

      if (newStatus === 'approved' && workout) {
        const userProfile = profiles?.find(p => String(p.id) === String(workout.user_id));
        const leagueObj = challenges?.find(c => String(c.id) === String(workout.challenge_id));
        const baseRules = leagueObj?.rules?.base || {};
        const workoutPts = Number(workout.points_computed) || 0;

        let bankDelta = 0;
        if (baseRules.dailyPointsEnabled && Number(baseRules.dailyPointsMax) > 0) {
          const cap = Number(baseRules.dailyPointsMax);
          const sameDayApproved = (pendingWorkouts || []).filter(
            w =>
              w.id !== workoutId &&
              w.status === 'approved' &&
              String(w.user_id) === String(workout.user_id) &&
              String(w.challenge_id) === String(workout.challenge_id) &&
              String(w.date).slice(0, 10) === String(workout.date).slice(0, 10)
          );
          const dayTotalBefore = sameDayApproved.reduce(
            (acc, item) => acc + (Number(item.points_computed) || 0),
            0
          );
          const dayTotalAfter = dayTotalBefore + workoutPts;
          if (dayTotalAfter > cap) {
            bankDelta = Math.max(0, dayTotalAfter - Math.max(cap, dayTotalBefore));
          }
        }

        let bankSaved = 0;
        if (bankDelta > 0 && workout.challenge_id && workout.user_id) {
          try {
            const { data: memRow } = await supabase
              .from('league_memberships')
              .select('id, bank_points')
              .eq('league_id', workout.challenge_id)
              .eq('user_id', workout.user_id)
              .maybeSingle();

            if (memRow) {
              const currentBank = Number(memRow.bank_points) || 0;
              const { error: bankUpdateError } = await supabase
                .from('league_memberships')
                .update({ bank_points: currentBank + bankDelta })
                .eq('id', memRow.id);

              if (!bankUpdateError) {
                bankSaved = bankDelta;
              }
            }
          } catch (bankErr) {
            console.log('Aviso ao atualizar bank_points em league_memberships:', bankErr);
          }
        }

        const fotosEvidencia = [
          workout.evidence_url,
          workout.evidence_url_2,
          workout.evidence_url_3,
          workout.foto1,
          workout.foto2,
          workout.foto3,
        ].filter(Boolean);

        const rankingPts = Math.max(0, workoutPts - bankSaved);

        try {
          const payloadFeedPost = {
            id: `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            challenge_id: String(workout.challenge_id || adminLeagueId || ''),
            user_id: String(workout.user_id),
            user_name: workout.user_name || userProfile?.full_name || userProfile?.nickname || 'Atleta',
            user_nickname: workout.user_nickname || userProfile?.nickname || '',
            user_avatar: workout.user_avatar || userProfile?.avatar_url || 'https://picsum.photos',
            activity_type: workout.activity || 'Treino',
            activity: workout.activity || 'Treino',
            caption: workout.caption || '',
            photo_evidence: fotosEvidencia[0] || null,
            all_photos: fotosEvidencia,
            duration_minutes: Number(workout.duration_minutes) || 0,
            points_to_ranking: rankingPts,
            points_to_bank: bankSaved,
            status: 'approved',
            created_at: new Date().toISOString(),
            likes: 0,
            comments: [],
          };

          const { error: feedError } = await supabase
            .from('feed_posts')
            .insert([payloadFeedPost]);

          if (feedError) {
            alert('Treino aprovado, mas erro ao publicar no Feed: ' + feedError.message);
          }
        } catch (feedErr) {
          console.log('Falha isolada ao publicar no feed_posts:', feedErr);
        }
      }
              if (newStatus === 'approved') {
          try {
            const leagueObj = (challenges || []).find(
              (c) => String(c.id) === String(workout.challenge_id || adminLeagueId || '')
            );
            const leagueName = leagueObj?.title || leagueObj?.name || 'Liga';
            const activityName = workout.activity || 'Treino';
            const isDailySteps = String(activityName).toLowerCase().includes('passos');

            const bonusDesperta = Number(workout.bonus_desperta) || 0;
            const bonusInquebravel = Number(workout.bonus_inquebravel) || 0;
            const bankPts = Number(bankSaved) || 0;
            const totalPts = Number(workoutPts) || 0;
            const basePts = Math.max(0, totalPts - bonusDesperta - bonusInquebravel);

            const enabledMap = leagueObj?.rules?.enabledActivities || {};
            const countsForRanking = isDailySteps
              ? enabledMap['Passos Diários'] !== false
              : true;

            const tiebreakersList = Array.isArray(leagueObj?.rules?.tiebreakers)
              ? leagueObj.rules.tiebreakers
              : [];
            const countsForTiebreaker = tiebreakersList.some(
              (t) =>
                t &&
                t.enabled !== false &&
                (t.id === 'dailySteps' ||
                  String(t.label || '').toLowerCase().includes('passos'))
            );

            let msg = '';
            if (isDailySteps && !countsForRanking && countsForTiebreaker) {
              msg = `${totalPts} pontos (Passos Diários) foram aprovados e adicionados para critério de desempate.`;
            } else {
              msg = `Treino Aprovado, você ganhou ${basePts} pontos`;
              if (bonusDesperta > 0) msg += ` + ${bonusDesperta} pontos do bônus O Desperta`;
              if (bonusInquebravel > 0) msg += ` + ${bonusInquebravel} pontos do bônus Inquebrável`;
              if (bankPts > 0) {
                msg += `, além de ${bankPts} pontos no Banco de Pontos, por exceder o limite de Teto Diário`;
              }
              msg += '.';

              if (isDailySteps && countsForRanking && countsForTiebreaker && totalPts > 0) {
                msg += ` Além disso, ${totalPts} pontos (Passos Diários) foram adicionados nos critérios de desempate.`;
              }
            }

            const dateLabel = workout.date || '';
            const timeLabel = workout.start_time
              ? `${workout.start_time}${workout.end_time ? `–${workout.end_time}` : ''}`
              : '';

            const { error: notifError } = await supabase.from('notifications').insert([{
              user_id: workout.user_id,
              type: 'workout_approved',
              title: 'Treino Aprovado',
              message: `${leagueName} • ${activityName}${dateLabel ? ` (${dateLabel}${timeLabel ? ` ${timeLabel}` : ''})` : ''} — ${msg}`,
              league_id: String(workout.challenge_id || adminLeagueId || ''),
              league_name: leagueName,
              workout_id: String(workout.id || workoutId || ''),
              workout_snapshot: {
                activity: activityName,
                date: dateLabel,
                start_time: workout.start_time || '',
                end_time: workout.end_time || '',
                duration_minutes: Number(workout.duration_minutes) || 0,
                km_distance: Number(workout.km_distance) || 0,
                caption: workout.caption || '',
                evidence_url: workout.evidence_url || null,
                evidence_url_2: workout.evidence_url_2 || workout.foto1 || null,
                evidence_url_3: workout.evidence_url_3 || workout.foto2 || null,
                all_photos: fotosEvidencia,
              },
              is_read: false,
              dismissed: false,
            }]);
            if (notifError) {
        console.log('Aviso ao inserir notificação de aprovação:', notifError);
      }
          } catch (notifErr) {
            console.log('Falha isolada ao criar notificação de aprovação:', notifErr);
          }
        }

      alert(
        newStatus === 'approved'
          ? 'Treino aprovado e publicado no Feed com sucesso! 🎉'
          : 'Treino rejeitado.'
      );

      if (setPendingWorkouts) {
        setPendingWorkouts(prev => prev.filter(w => w.id !== workoutId));
      }
      if (fetchDataFromSupabase) await fetchDataFromSupabase();
    } catch (err) {
      console.log('Erro ao moderar treino:', err);
      alert('Erro inesperado ao moderar treino.');
    }
  }

  // 6. PRIVILÉGIOS: TORNAR OU REMOVER ADMINISTRADOR DA LIGA
  async function handleToggleAdmin(membro) {
    if (!currentAdminLeague) {
      alert('Sem permissão de administrador nesta liga.');
      return;
    }
    try {
      const novoValor = !Boolean(membro.is_admin);
      const { error } = await supabase
        .from('league_memberships')
        .update({ is_admin: novoValor })
        .eq('id', membro.id);

      if (error) throw error;
      await loadManagementData();
      if (fetchDataFromSupabase) await fetchDataFromSupabase();
    } catch (err) {
      alert('Erro ao atualizar privilégio: ' + err.message);
    }
  }

  const leaguePendingWorkouts = (pendingWorkouts || []).filter(
    w => !adminLeagueId || String(w.challenge_id) === String(adminLeagueId)
  );

  return (
    <>
      {adminChallenges.length === 0 ? (
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.pageTitle}>🛡️ Painel de Moderação Administrativa</Text>
          <Text style={styles.pageSubtitle}>
            Acesso restrito: não é criador nem administrador autorizado em nenhuma liga.
          </Text>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.container}>
          {/* 2º SEÇÃO MANTIDA INTEGRALMENTE: PAINEL DE MODERAÇÃO ADMINISTRATIVA */}
          <Text style={styles.pageTitle}>🛡️ Painel de Moderação Administrativa</Text>
          <Text style={styles.pageSubtitle}>Fiscalize as evidências de imagem para liberar a pontuação oficial.</Text>
          {/* 🎯 SELETOR EXCLUSIVO DE LIGA PARA ADMINISTRAÇÃO INDIVIDUALIZADA */}
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: '#CBD5E1', padding: 12, marginBottom: 14 }}>
            <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#1E3A8A', marginBottom: 6 }}>
              🛡️ Selecione a Liga para Administrar:
            </Text>
            <TouchableOpacity
              onPress={() => setIsAdminLeaguePickerOpen(true)}
              style={{ backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, height: 42, justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#F97316' }}>
                {currentAdminLeagueLabel} ▾
              </Text>
            </TouchableOpacity>
          </View>

          {/* Modal com a lista das ligas para o Admin escolher */}
          <Modal visible={isAdminLeaguePickerOpen} transparent={true} animationType="fade">
            <TouchableOpacity
              style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 }}
              activeOpacity={1}
              onPress={() => setIsAdminLeaguePickerOpen(false)}
            >
              <View style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: 400, borderRadius: 12, padding: 16 }}>
                <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#1E3A8A', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', paddingBottom: 8 }}>
                  Selecione a Liga para Gerenciar:
                </Text>
                <ScrollView style={{ maxHeight: 260 }}>
                  {adminChallenges.length === 0 ? (
                    <Text style={{ fontSize: 13, color: '#64748B', paddingVertical: 12, textAlign: 'center' }}>
                      Você não possui permissão de administrador em nenhuma liga.
                    </Text>
                  ) : (
                    adminChallenges.map((league) => {
                      const isSelected = league.id === adminLeagueId;
                      const label = league.title || league.name || 'Liga';
                      return (
                        <TouchableOpacity
                          key={league.id}
                          onPress={() => {
                            setAdminLeagueId(league.id);
                            setIsAdminLeaguePickerOpen(false);
                          }}
                          style={{
                            paddingVertical: 12,
                            paddingHorizontal: 10,
                            borderRadius: 6,
                            marginBottom: 4,
                            backgroundColor: isSelected ? '#FFF7ED' : 'transparent'
                          }}
                        >
                          <Text style={{ fontSize: 13, fontWeight: isSelected ? 'bold' : '500', color: isSelected ? '#EA580C' : '#334155' }}>
                            {label} {isSelected && '✓'}
                          </Text>
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
                <TouchableOpacity
                  onPress={() => setIsAdminLeaguePickerOpen(false)}
                  style={{ marginTop: 12, backgroundColor: '#CBD5E1', paddingVertical: 10, borderRadius: 6, alignItems: 'center' }}
                >
                  <Text style={{ color: '#334155', fontSize: 13, fontWeight: 'bold' }}>Cancelar</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </Modal>

          {/* ⚙️ BOTÃO MESTRE: EDITAR/DEFINIR REGRAS DA LIGA/DESAFIO DA LIGA */}
          <TouchableOpacity
            onPress={() => setIsRulesModalOpen(true)}
            style={{
              backgroundColor: '#EBF1FA',
              borderRadius: 8,
              paddingVertical: 14,
              paddingHorizontal: 16,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 12,
              borderWidth: 1,
              borderColor: '#D0E0F5'
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontSize: 18, marginRight: 10 }}>⚙️</Text>
              <Text style={{ fontSize: 14, color: '#1E3A8A', fontWeight: '600' }}>
                EDITAR/DEFINIR REGRAS DA LIGA/DESAFIO DA LIGA
              </Text>
            </View>
            <Text style={{ fontSize: 14, color: '#1E3A8A', fontWeight: 'bold' }}>➔</Text>
          </TouchableOpacity>

          {/* ⚖️ ABA COLAPSÁVEL: CENTRAL DE APROVAÇÃO DE TREINOS */}
          <View style={{ marginBottom: 16, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' }}>
            <TouchableOpacity
              onPress={() => setIsAdminAprovacaoOpen(!isAdminAprovacaoOpen)}
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, backgroundColor: '#F8FAFC', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: '#1E3A8A' }}>
                ⚖️ APROVAÇÃO DE TREINOS ({leaguePendingWorkouts.length})
              </Text>
              <Text style={{ fontSize: 12, color: '#64748B', fontWeight: 'bold' }}>
                {isAdminAprovacaoOpen ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {isAdminAprovacaoOpen && (
              <View style={{ padding: 12, backgroundColor: '#F1F5F9' }}>
                <ScrollView style={{ maxHeight: 450 }} nestedScrollEnabled={true}>
                  {leaguePendingWorkouts.length === 0 ? (
                    <Text style={{ padding: 14, fontSize: 13, color: '#1E3A8A', textAlign: 'center', fontWeight: '700', backgroundColor: '#EFF6FF', borderRadius: 6, borderWidth: 1, borderColor: '#BFDBFE' }}>
                      Não há treinos aguardando validação no momento. Bom descanso!
                    </Text>
                  ) : (
                    leaguePendingWorkouts.map((workout) => {
                      const userProfile = profiles?.find(p => p.id === workout.user_id);
                      return (
                        <View key={workout.id} style={{ backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#CBD5E1', padding: 14, marginBottom: 12 }}>

                          {/* 1. PERFIL DO ATLETA */}
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, borderBottomWidth: 0.5, borderBottomColor: '#E2E8F0', paddingBottom: 8 }}>
                            <Image source={{ uri: userProfile?.avatar_url || 'https://picsum.photos' }} style={{ width: 36, height: 36, borderRadius: 18, marginRight: 10, backgroundColor: '#CBD5E1' }} />
                            <Text style={{ fontSize: 14, fontWeight: '800', color: '#1E3A8A' }}>{userProfile?.nickname || workout.user_id.substring(0, 8)}</Text>
                          </View>

                          {/* 2. DADOS DO TREINO EFETUADO */}
                          <View style={{ gap: 4, marginBottom: 12 }}>
                            <Text style={{ fontSize: 13, color: '#334155', fontWeight: '600' }}>
                              🔹 Treino efetuado: <Text style={{ fontWeight: 'bold' }}>{workout.activity}</Text>
                            </Text>
                            <Text style={{ fontSize: 13, color: '#334155', fontWeight: '600' }}>
                              📅 Data de registro do treino: <Text style={{ fontWeight: 'bold' }}>{workout.date}</Text>
                            </Text>
                            {(workout.start_time || workout.end_time) ? (
                              <Text style={{ fontSize: 13, color: '#334155', fontWeight: '600' }}>
                                ⏰ Horário: <Text style={{ fontWeight: 'bold' }}>{workout.start_time || '--:--'} às {workout.end_time || '--:--'}</Text>
                              </Text>
                            ) : null}
                            <Text style={{ fontSize: 13, color: '#334155', fontWeight: '600' }}>
                              ⏱️ Tempo de registro do treino: <Text style={{ fontWeight: 'bold' }}>{workout.duration_minutes || 0} minutos</Text>
                            </Text>
                            {Number(workout.km_distance) > 0 ? (
                              <Text style={{ fontSize: 13, color: '#334155', fontWeight: '600' }}>
                                📏 Distância Percorrida registrada: <Text style={{ fontWeight: 'bold' }}>{workout.km_distance} km</Text>
                              </Text>
                            ) : null}
                            {Number(workout.bonus_desperta) > 0 ? (
                              <Text style={{ fontSize: 13, color: '#16A34A', fontWeight: 'bold' }}>
                                🌅 Bônus O Desperta: +{workout.bonus_desperta} pts
                              </Text>
                            ) : null}
                            {Number(workout.bonus_inquebravel) > 0 ? (
                              <Text style={{ fontSize: 13, color: '#EA580C', fontWeight: 'bold' }}>
                                🔥 Bônus O Inquebrável: +{workout.bonus_inquebravel} pts
                              </Text>
                            ) : null}
                            <Text style={{ fontSize: 13, color: '#1E3A8A', fontWeight: 'bold', marginTop: 4 }}>
                              🏆 Pontuação que o treino vai valer: {workout.points_computed || 0} pts
                            </Text>
                          </View>

                          {/* 3. FOTOS DE EVIDÊNCIAS REGISTRADAS */}
                          <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569', marginBottom: 6 }}>📸 Fotos de Evidências:</Text>
                          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
                            {workout.evidence_url ? (
                              <Image source={{ uri: workout.evidence_url }} style={{ flex: 1, aspectRatio: 1.4, borderRadius: 6, backgroundColor: '#CBD5E1' }} resizeMode="cover" />
                            ) : (
                              <Text style={{ fontSize: 12, color: '#EF4444', fontWeight: '600' }}>⚠️ Treino enviado sem foto de evidência!</Text>
                            )}
                          </View>

                          {/* 4. BOTÕES DE DECISÃO */}
                          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8, borderTopWidth: 0.5, borderTopColor: '#E2E8F0', paddingTop: 10 }}>
                            <TouchableOpacity
                                           onPress={() => {
                                    setRejectTargetWorkout(workout);
                                    setRejectReason('');
                                     setIsRejectModalOpen(true);
                               }}
                              style={{ backgroundColor: '#FEE2E2', paddingVertical: 7, paddingHorizontal: 16, borderRadius: 6, borderWidth: 1, borderColor: '#FCA5A5' }}
                            >
                              <Text style={{ color: '#EF4444', fontSize: 12, fontWeight: '700' }}>Rejeitar Treino</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => handleModerateWorkout(workout.id, 'approved')}
                              style={{ backgroundColor: '#DCFCE7', paddingVertical: 7, paddingHorizontal: 16, borderRadius: 6, borderWidth: 1, borderColor: '#86EFAC' }}
                            >
                              <Text style={{ color: '#16A34A', fontSize: 12, fontWeight: '700' }}>Aprovar Treino</Text>
                            </TouchableOpacity>
                          </View>

                        </View>
                      );
                    })
                  )}
                </ScrollView>
              </View>
            )}
          </View>

          {/* 1º NOVA ABA COLAPSÁVEL: GERENCIAMENTO DA LIGA/DESAFIO DA LIGA */}
          <TouchableOpacity
            style={styles.accordionHeader}
            onPress={() => setIsManagementOpen(!isManagementOpen)}
          >
            <Text style={styles.accordionTitle}>⚙️ Gerenciamento da Liga/Desafio da Liga</Text>
            <Text style={styles.accordionArrow}>{isManagementOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {isManagementOpen && (
            <View style={styles.accordionContent}>

              {/* a. Solicitação de Entradas de Novos Membros na Liga */}
              <Text style={styles.subSectionTitle}>📩 Solicitação de Entradas de Novos Membros na Liga:</Text>
              {leagueRequests.length === 0 ? (
                <Text style={styles.emptyText}>Nenhuma solicitação de entrada na liga pendente.</Text>
              ) : (
                leagueRequests.map((req) => {
                  const prof = profiles?.find(p => p.id === req.user_id);
                  return (
                    <View key={req.id} style={styles.requestRow}>
                      <View style={styles.userInfo}>
                        <Image
                          source={{ uri: prof?.avatar_url || 'https://placeholder.com' }}
                          style={styles.userAvatar}
                        />
                        <Text style={styles.userNickname}>{prof?.nickname || 'Atleta Anônimo'}</Text>
                      </View>
                      <View style={styles.btnRow}>
                        <TouchableOpacity
                          style={[styles.actionBtn, styles.btnAccept]}
                          onPress={() => handleLeagueDecision(req.id, req.user_id, req.league_id, true)}
                        >
                          <Text style={styles.btnText}>ACEITAR</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.actionBtn, styles.btnReject]}
                          onPress={() => handleLeagueDecision(req.id, req.user_id, req.league_id, false)}
                        >
                          <Text style={styles.btnText}>REJEITAR</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}

              {/* b. Solicitação Para Atletas Ativos */}
              <Text style={[styles.subSectionTitle, { marginTop: 14 }]}>⚡ Solicitação Para Atletas Ativos:</Text>
              {challengeRequests.length === 0 ? (
                <Text style={styles.emptyText}>Nenhuma solicitação de inscrição no desafio pendente.</Text>
              ) : (
                challengeRequests.map(function (req) {
                  var prof = profiles ? profiles.find(function (p) { return p.id === req.user_id; }) : null;
                  return (
                    <View key={req.id} style={styles.requestRow}>
                      <View style={styles.userInfo}>
                        <Image
                          source={{ uri: (prof && prof.avatar_url) ? prof.avatar_url : 'https://placeholder.com' }}
                          style={styles.userAvatar}
                        />
                        <Text style={styles.userNickname}>{(prof && prof.nickname) ? prof.nickname : 'Atleta Anônimo'}</Text>
                      </View>

                      <View style={styles.btnRow}>
                        <TouchableOpacity
                          style={[styles.actionBtn, styles.btnAccept]}
                          onPress={() => handleChallengeDecision(req.id, req.user_id, req.league_id, true)}
                        >
                          <Text style={styles.btnText}>APROVAR</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.actionBtn, styles.btnReject]}
                          onPress={() => handleChallengeDecision(req.id, req.user_id, req.league_id, false)}
                        >
                          <Text style={styles.btnText}>RECUSAR</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}

              {/* c. Membros */}
              <Text style={[styles.subSectionTitle, { marginTop: 14 }]}>👥 Membros:</Text>
              {leagueMembers.length === 0 ? (
                <Text style={styles.emptyText}>Nenhum membro aprovado nesta liga ainda.</Text>
              ) : (
                leagueMembers.map((member) => {
                  const userProf = profiles?.find(p => p.id === member.user_id);
                  return (
                    <View key={member.id} style={styles.memberRow}>
                      <View style={styles.userInfo}>
                        <Image
                          source={{ uri: userProf?.avatar_url || 'https://placeholder.com' }}
                          style={styles.userAvatar}
                        />
                        <Text style={styles.userNickname}>{userProf?.nickname || 'Atleta Anônimo'}</Text>
                      </View>

                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={styles.memberStatusTag}>{member.status}</Text>

                        {member.status === 'ATLETA ATIVO' && (
                          <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#1E3A8A', marginLeft: 8, paddingHorizontal: 10, paddingVertical: 6 }]}
                            onPress={() => handleDemoteToSpectator(member.user_id, member.id)}
                          >
                            <Text style={styles.btnText}>🔭</Text>
                          </TouchableOpacity>
                        )}

                        {member.user_id !== currentUser?.id && (
                          <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#EF4444', marginLeft: 6, paddingHorizontal: 10, paddingVertical: 6 }]}
                            onPress={() => handleRemoveMember(member.user_id, member.id)}
                          >
                            <Text style={styles.btnText}>🗑️</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })
              )}

            </View>
          )}

          {/* 🎯 2º NOVA ABA COLAPSÁVEL: ADICIONAR PONTOS MANUALMENTE */}
          <TouchableOpacity
            onPress={() => setIsAdminManualPointsOpen(!isAdminManualPointsOpen)}
            style={styles.accordionHeader}
          >
            <Text style={styles.accordionTitle}>➕ Adicionar Pontos Manualmente</Text>
            <Text style={styles.accordionArrow}>{isAdminManualPointsOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {isAdminManualPointsOpen && (
            <View style={styles.accordionContent}>
              <AdminPontosManuais
                isOpen={isAdminManualPointsOpen}
                setIsOpen={setIsAdminManualPointsOpen}
                states={getAdminManualPointsStates()}
                enabledActivities={enabledActivities}
                ligasDisponiveis={challenges || []}
                selectedLeague={currentAdminLeague}
                atletasAtivos={(leagueMembers || [])
                  .filter(m => m.status === 'ATLETA ATIVO')
                  .map(m => {
                    const prof = (profiles || []).find(p => String(p.id) === String(m.user_id));
                    return {
                      ...m,
                      name: prof?.nickname || prof?.full_name || 'Atleta MuvFit',
                      avatar: prof?.avatar_url || 'https://via.placeholder.com/100'
                    };
                  })}
              />
            </View>
          )}

          {/* 🛡️ 3º NOVA ABA COLAPSÁVEL: PRIVILÉGIOS DE MEMBROS */}
          <TouchableOpacity
            onPress={() => setIsPrivilegiosOpen(!isPrivilegiosOpen)}
            style={styles.accordionHeader}
          >
            <Text style={styles.accordionTitle}>🛡️ Privilégios de Membros</Text>
            <Text style={styles.accordionArrow}>{isPrivilegiosOpen ? '▲' : '▼'}</Text>
          </TouchableOpacity>

          {isPrivilegiosOpen && (
            <AdminPrivilegiosMembros
              isOpen={isPrivilegiosOpen}
              setIsOpen={setIsPrivilegiosOpen}
              membros={(leagueMembers || []).map((m) => {
                const prof = (profiles || []).find((p) => String(p.id) === String(m.user_id));
                return {
                  ...m,
                  name: prof?.nickname || prof?.full_name || 'Membro MuvFit',
                  avatar: prof?.avatar_url || 'https://via.placeholder.com/100'
                };
              })}
              creatorId={currentAdminLeague?.creator_id || currentAdminLeague?.created_by}
              onToggleAdmin={handleToggleAdmin}
            />
          )}

          {/* ⚙️ WINDOW MODAL: DEFINIÇÃO DE REGRAS DA LIGA / BASE DA LIGA */}
          <Modal
            animationType="slide"
            transparent={true}
            visible={isRulesModalOpen}
            onRequestClose={() => setIsRulesModalOpen(false)}
          >
            <View style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.6)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
              <View style={{ backgroundColor: '#FFFFFF', width: '100%', height: '90%', borderRadius: 12, padding: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 5 }}>

                {/* 🔝 CABEÇALHO DO MODAL */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', marginBottom: 16 }}>
                  <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#1E3A8A', flex: 1, paddingRight: 8 }}>
                    ⚙️ REGRAS DA LIGA / BASE DA LIGA - <Text style={{ color: '#F97316' }}>{currentAdminLeagueLabel}</Text>
                  </Text>
                  <TouchableOpacity
                    onPress={() => setIsRulesModalOpen(false)}
                    style={{ backgroundColor: '#EF4444', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6 }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: 'bold' }}>Fechar</Text>
                  </TouchableOpacity>
                </View>

                {/* 📜 CONTEÚDO ROLÁVEL COM RETÂNGULO EXPANSÍVEL */}
                <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={true} nestedScrollEnabled={true}>

                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#64748B', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    Selecione o Item para Configurar:
                  </Text>

                  {/* 📦 RETÂNGULO MESTRE UNIFICADO */}
                  <View style={{ borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, backgroundColor: '#FFFFFF', overflow: 'hidden' }}>

                    {/* 🔝 TOPO FIXO DINÂMICO: EXIBE O ITEM SELECIONADO ATUAL */}
                    <TouchableOpacity
                      onPress={() => setIsRulesDropdownOpen(!isRulesDropdownOpen)}
                      style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, backgroundColor: '#F8FAFC', borderBottomWidth: isRulesDropdownOpen ? 1 : 0, borderColor: '#E2E8F0' }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Text style={{ fontSize: 16, marginRight: 10 }}>
                          {selectedRuleTab === 'Base da Liga' ? '📂' :
                           selectedRuleTab === 'Musculação' ? '💪' :
                           selectedRuleTab === 'Crossfit' ? '🏋️' :
                           selectedRuleTab === 'Aeróbico' ? '🔥' :
                           selectedRuleTab === 'Corrida' ? '🏃' :
                           selectedRuleTab === 'Caminhada' ? '🚶' :
                           selectedRuleTab === 'Bike' ? '🚴' :
                           selectedRuleTab === 'Lutas' ? '🥋' :
                           selectedRuleTab === 'Esportes Coletivos' ? '⚽' : '👣'}
                        </Text>
                        <Text style={{ fontSize: 14, color: '#1E3A8A', fontWeight: '700' }}>
                          {selectedRuleTab === 'Base da Liga' ? 'Base da Liga' :
                           selectedRuleTab === 'Crossfit' ? 'Crossfit / Funcional' :
                           selectedRuleTab === 'Lutas' ? 'Lutas / Esportes Individuais' : selectedRuleTab}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 12, color: '#64748B', transform: [{ rotate: isRulesDropdownOpen ? '90deg' : '0deg' }] }}>➔</Text>
                    </TouchableOpacity>

                    {/* 🔽 LISTA EXPANSÍVEL: RENDERIZA AS OUTRAS 9 OPÇÕES QUANDO ABERTO */}
                    {isRulesDropdownOpen && (
                      <View style={{ backgroundColor: '#FFFFFF' }}>
                        {[
                          { id: 'Base da Liga', label: '📂 Base da Liga' },
                          { id: 'Musculação', label: '💪 Musculação' },
                          { id: 'Crossfit', label: '🏋️ Crossfit / Funcional' },
                          { id: 'Aeróbico', label: '🔥 Aeróbico' },
                          { id: 'Corrida', label: '🏃 Corrida' },
                          { id: 'Caminhada', label: '🚶 Caminhada' },
                          { id: 'Bike', label: '🚴 Bike' },
                          { id: 'Lutas', label: '🥋 Lutas / Esportes Individuais' },
                          { id: 'Esportes Coletivos', label: '⚽ Esportes Coletivos' },
                          { id: 'Passos Diários', label: '👣 Passos Diários' }
                        ].map((item) => (
                          <TouchableOpacity
                            key={item.id}
                            onPress={() => {
                              setSelectedRuleTab(item.id);
                              setIsRulesDropdownOpen(false);
                            }}
                            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', backgroundColor: selectedRuleTab === item.id ? '#F0F5FF' : '#FFFFFF' }}
                          >
                            <Text style={{ fontSize: 14, color: '#334155', fontWeight: selectedRuleTab === item.id ? '600' : '400' }}>
                              {item.label}
                            </Text>
                            <Text style={{ fontSize: 11, color: '#94A3B8' }}>➔</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>

                  {/* 🖥️ CONTAINER DE RENDERIZAÇÃO DINÂMICA */}
                  <View style={{ marginTop: 20, paddingHorizontal: 4 }}>
                    <Text style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic', textAlign: 'center', marginTop: 10 }}>
                      Item selecionado atual: {selectedRuleTab === 'Base da Liga' ? '📂 Base da Liga' : selectedRuleTab}
                    </Text>
                    {/* 🟠 CHECKBOX MESTRE: HABILITAR/DESABILITAR ATIVIDADE (EXCETO BASE DA LIGA) */}
                    {selectedRuleTab !== 'Base da Liga' && (
                      <TouchableOpacity
                        onPress={() => {
                          setEnabledActivities(prev => ({
                            ...prev,
                            [selectedRuleTab]: !prev[selectedRuleTab]
                          }));
                        }}
                        style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 4, paddingHorizontal: 4 }}
                      >
                        <View style={{
                          width: 20,
                          height: 20,
                          borderWidth: 2,
                          borderColor: '#FF6B00',
                          borderRadius: 4,
                          justifyContent: 'center',
                          alignItems: 'center',
                          backgroundColor: enabledActivities[selectedRuleTab] ? '#FF6B00' : 'transparent',
                          marginRight: 10
                        }}>
                          {enabledActivities[selectedRuleTab] && <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' }}>✓</Text>}
                        </View>
                        <Text style={{ fontSize: 16, color: '#FF6B00', fontWeight: 'bold' }}>Habilitar Atividade</Text>
                      </TouchableOpacity>
                    )}

                    {/* 📂 INTERFACE DINÂMICA: CAMPOS DA BASE DA LIGA */}
                    {selectedRuleTab === 'Base da Liga' && (
                      <View style={{ marginTop: 16, padding: 12, backgroundColor: '#F8FAFC', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' }}>

                        {/* 1. DETERMINAR PERÍODO DE DURAÇÃO */}
                        <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E3A8A', marginBottom: 8, textTransform: 'uppercase' }}>
                          1. Período de Duração do Desafio:
                        </Text>
                        <View style={{ flexDirection: 'row', backgroundColor: '#FFFFFF', borderRadius: 6, borderWidth: 1, borderColor: '#CBD5E1', padding: 4, marginBottom: 12 }}>
                          {['SEMANAL', 'MENSAL', 'ANUAL'].map((periodo) => (
                            <TouchableOpacity
                              key={periodo}
                              onPress={() => setLeagueDuration(periodo)}
                              style={{ flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 4, backgroundColor: leagueDuration === periodo ? '#1E3A8A' : 'transparent' }}
                            >
                              <Text style={{ fontSize: 12, fontWeight: '700', color: leagueDuration === periodo ? '#FFFFFF' : '#64748B' }}>
                                {periodo}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>

                        {/* TEXTO EXPLICATIVO DO PERÍODO SELECIONADO */}
                        <View style={{ backgroundColor: '#EFF6FF', padding: 10, borderRadius: 6, marginBottom: 20, borderWidth: 0.5, borderColor: '#BFDBFE' }}>
                          <Text style={{ fontSize: 11, color: '#1E40AF', lineHeight: 16 }}>
                            {leagueDuration === 'SEMANAL' && "🔹 REGRA: Termina sempre no próximo sábado às 23:59:00, independente do dia que foi criado. O pódio vai para o Feed e os pontos zeram no domingo às 00:00:00, reabrindo a inscrição para a próxima semana."}
                            {leagueDuration === 'MENSAL' && "🔹 REGRA: Termina sempre no último dia do mês corrente às 23:59:00. O pódio vai para o Feed e os pontos zeram no dia 1º do próximo mês às 00:00:00, reabrindo a inscrição."}
                            {leagueDuration === 'ANUAL' && "🔹 REGRA: Termina sempre no dia 31 de Dezembro às 23:59:00 do ano vigente. O pódio vai para o Feed e os pontos zeram no dia 1º de Janeiro às 00:00:00, reabrindo a inscrição."}
                          </Text>
                        </View>

                        {/* 2. LIMITES E RECOMPENSAS (BASE DA LIGA) */}
                        <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E3A8A', marginBottom: 12, textTransform: 'uppercase' }}>
                          2. Limites e Bônus da Liga:
                        </Text>

                        {/* A. TETO DE PONTOS DIÁRIO */}
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16, justifyContent: 'space-between', backgroundColor: '#FFFFFF', padding: 10, borderRadius: 6, borderWidth: 1, borderColor: '#E2E8F0' }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                            <TouchableOpacity
                              onPress={() => setDailyPointsEnabled(!dailyPointsEnabled)}
                              style={{ width: 18, height: 18, borderWidth: 1.5, borderColor: '#1E3A8A', borderRadius: 4, justifyContent: 'center', alignItems: 'center', backgroundColor: dailyPointsEnabled ? '#1E3A8A' : 'transparent' }}
                            >
                              {dailyPointsEnabled && <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>✓</Text>}
                            </TouchableOpacity>
                            <Text style={{ fontSize: 13, color: '#334155', marginLeft: 8, fontWeight: '600' }}>Teto de Pontos Diário</Text>
                          </View>
                          {dailyPointsEnabled && (
                            <TextInput
                              value={dailyPointsMax}
                              onChangeText={setDailyPointsMax}
                              placeholder="Ex: 15000"
                              keyboardType="numeric"
                              style={{ width: 90, height: 34, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, paddingHorizontal: 8, fontSize: 13, color: '#334155', textAlign: 'center', backgroundColor: '#F8FAFC' }}
                            />
                          )}
                        </View>

                        {/* B. BÔNUS: O INQUEBRÁVEL */}
                        <View style={{ marginBottom: 16, backgroundColor: '#FFFFFF', padding: 10, borderRadius: 6, borderWidth: 1, borderColor: '#E2E8F0' }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: bonusInquebravelEnabled ? 10 : 0 }}>
                            <TouchableOpacity
                              onPress={() => setBonusInquebravelEnabled(!bonusInquebravelEnabled)}
                              style={{ width: 18, height: 18, borderWidth: 1.5, borderColor: '#1E3A8A', borderRadius: 4, justifyContent: 'center', alignItems: 'center', backgroundColor: bonusInquebravelEnabled ? '#1E3A8A' : 'transparent' }}
                            >
                              {bonusInquebravelEnabled && <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>✓</Text>}
                            </TouchableOpacity>
                            <Text style={{ fontSize: 13, color: '#334155', marginLeft: 8, fontWeight: '600' }}>🪨 O Inquebrável (Dias Consecutivos)</Text>
                          </View>
                          {bonusInquebravelEnabled && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                              <TextInput
                                value={bonusInquebravelDays}
                                onChangeText={setBonusInquebravelDays}
                                placeholder="Qtd Dias (X)"
                                keyboardType="numeric"
                                style={{ flex: 0.48, height: 34, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, paddingHorizontal: 8, fontSize: 12, color: '#334155', textAlign: 'center' }}
                              />
                              <TextInput
                                value={bonusInquebravelPoints}
                                onChangeText={setBonusInquebravelPoints}
                                placeholder="Pontos (Z)"
                                keyboardType="numeric"
                                style={{ flex: 0.48, height: 34, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, paddingHorizontal: 8, fontSize: 12, color: '#334155', textAlign: 'center' }}
                              />
                            </View>
                          )}
                        </View>

                        {/* C. BÔNUS: O DESPERTA */}
                        <View style={{ marginBottom: 16, backgroundColor: '#FFFFFF', padding: 10, borderRadius: 6, borderWidth: 1, borderColor: '#E2E8F0' }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: bonusDespertaEnabled ? 12 : 0 }}>
                            <TouchableOpacity
                              onPress={() => setBonusDespertaEnabled(!bonusDespertaEnabled)}
                              style={{ width: 18, height: 18, borderWidth: 1.5, borderColor: '#1E3A8A', borderRadius: 4, justifyContent: 'center', alignItems: 'center', backgroundColor: bonusDespertaEnabled ? '#1E3A8A' : 'transparent' }}
                            >
                              {bonusDespertaEnabled && <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>✓</Text>}
                            </TouchableOpacity>
                            <Text style={{ fontSize: 13, color: '#334155', marginLeft: 8, fontWeight: '600' }}>⏰ O Desperta (Treino Matinal)</Text>
                          </View>
                          {bonusDespertaEnabled && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>

                              {/* SELETOR DE HORÁRIO EM PEQUENOS QUADRADOS COM SETAS */}
                              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 0.5 }}>
                                <View style={{ alignItems: 'center' }}>
                                  <TouchableOpacity onPress={() => setBonusDespertaHour(prev => String(Math.min(23, Number(prev) + 1)).padStart(2, '0'))} style={{ padding: 2 }}><Text style={{ fontSize: 10, color: '#1E3A8A' }}>▲</Text></TouchableOpacity>
                                  <View style={{ width: 34, height: 28, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' }}>
                                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155' }}>{bonusDespertaHour}</Text>
                                  </View>
                                  <TouchableOpacity onPress={() => setBonusDespertaHour(prev => String(Math.max(0, Number(prev) - 1)).padStart(2, '0'))} style={{ padding: 2 }}><Text style={{ fontSize: 10, color: '#1E3A8A' }}>▼</Text></TouchableOpacity>
                                </View>

                                <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#64748B', marginHorizontal: 6 }}>:</Text>

                                <View style={{ alignItems: 'center' }}>
                                  <TouchableOpacity onPress={() => setBonusDespertaMin(prev => String(Math.min(59, Number(prev) + 5)).padStart(2, '0'))} style={{ padding: 2 }}><Text style={{ fontSize: 10, color: '#1E3A8A' }}>▲</Text></TouchableOpacity>
                                  <View style={{ width: 34, height: 28, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' }}>
                                    <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155' }}>{bonusDespertaMin}</Text>
                                  </View>
                                  <TouchableOpacity onPress={() => setBonusDespertaMin(prev => String(Math.max(0, Number(prev) - 5)).padStart(2, '0'))} style={{ padding: 2 }}><Text style={{ fontSize: 10, color: '#1E3A8A' }}>▼</Text></TouchableOpacity>
                                </View>
                              </View>

                              <TextInput
                                value={bonusDespertaPoints}
                                onChangeText={setBonusDespertaPoints}
                                placeholder="Pontos (F)"
                                keyboardType="numeric"
                                style={{ flex: 0.45, height: 34, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, paddingHorizontal: 8, fontSize: 12, color: '#334155', textAlign: 'center' }}
                              />
                            </View>
                          )}
                        </View>

                        {/* 🔒 TRAVA DE REPETIÇÃO DE MODALIDADE (NATIVA) */}
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <TouchableOpacity
                            onPress={() => setTravaRepeticaoEnabled(!travaRepeticaoEnabled)}
                            style={{ width: 18, height: 18, borderWidth: 1.5, borderColor: '#1E3A8A', borderRadius: 4, justifyContent: 'center', alignItems: 'center', backgroundColor: travaRepeticaoEnabled ? '#1E3A8A' : 'transparent', marginRight: 8 }}
                          >
                            {travaRepeticaoEnabled && <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>✓</Text>}
                          </TouchableOpacity>
                          <Text style={{ fontSize: 13, color: '#334155', fontWeight: '600' }}>🔒 Trava de Repetição:</Text>
                        </View>

                        {travaRepeticaoEnabled && (
                          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <TouchableOpacity
                              onPress={() => {
                                const atual = parseInt(travaRepeticaoMax) || 1;
                                setTravaRepeticaoMax(String(atual > 1 ? atual - 1 : 5));
                              }}
                              style={{ width: 28, height: 28, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' }}
                            >
                              <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#64748B' }}>-</Text>
                            </TouchableOpacity>

                            <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E3A8A', paddingHorizontal: 10 }}>
                              {travaRepeticaoMax}x
                            </Text>

                            <TouchableOpacity
                              onPress={() => {
                                const atual = parseInt(travaRepeticaoMax) || 1;
                                setTravaRepeticaoMax(String(atual < 5 ? atual + 1 : 1));
                              }}
                              style={{ width: 28, height: 28, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC', marginRight: 6 }}
                            >
                              <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#64748B' }}>+</Text>
                            </TouchableOpacity>
                            <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '700' }}>ao dia</Text>
                          </View>
                        )}

                        {/* 4. CRITÉRIOS DE DESEMPATE (ESTILO BRASILEIRÃO) */}
                        <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E3A8A', marginBottom: 12, textTransform: 'uppercase', marginTop: 16 }}>
                          4. Critérios de Desempate da Liga:
                        </Text>
                        {[
                          { id: 'banco', label: '📊 Banco de Pontos', enabled: bancoDesempateEnabled, setEnabled: setBancoDesempateEnabled, ordem: bancoDesempateOrdem, dependeTeto: true },
                          { id: 'passos', label: '👣 Passos Diários', enabled: passosDesempateEnabled, setEnabled: setPassosDesempateEnabled, ordem: passosDesempateOrdem, dependeTeto: false },
                          { id: 'km', label: '🏃 KM Total Percorrido', enabled: kmDesempateEnabled, setEnabled: setKmDesempateEnabled, ordem: kmDesempateOrdem, dependeTeto: false },
                          { id: 'tempo', label: '⏱️ Tempo em Atividade', enabled: tempoDesempateEnabled, setEnabled: setTempoDesempateEnabled, ordem: tempoDesempateOrdem, dependeTeto: false }
                        ].map((crit) => {
                          const desabilitadoPorRegra = crit.dependeTeto && !dailyPointsEnabled;

                          return (
                            <View key={crit.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 10, backgroundColor: desabilitadoPorRegra ? '#F1F5F9' : '#FFFFFF', borderRadius: 6, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 8, zIndex: openOrdinalDropdown === crit.id ? 9999 : 1 }}>
                              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, opacity: desabilitadoPorRegra ? 0.5 : 1 }}>
                                <TouchableOpacity
                                  disabled={desabilitadoPorRegra}
                                  onPress={() => crit.setEnabled(!crit.enabled)}
                                  style={{ width: 18, height: 18, borderWidth: 1.5, borderColor: '#1E3A8A', borderRadius: 4, justifyContent: 'center', alignItems: 'center', backgroundColor: crit.enabled && !desabilitadoPorRegra ? '#1E3A8A' : 'transparent' }}
                                >
                                  {crit.enabled && !desabilitadoPorRegra && <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>✓</Text>}
                                </TouchableOpacity>
                                <Text style={{ fontSize: 13, color: '#334155', marginLeft: 8, fontWeight: '600' }}>{crit.label}</Text>
                              </View>

                              {crit.enabled && !desabilitadoPorRegra && (
                                <View style={{ position: 'relative' }}>
                                  <TouchableOpacity
                                    onPress={() => setOpenOrdinalDropdown(openOrdinalDropdown === crit.id ? null : crit.id)}
                                    style={{ width: 55, height: 32, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC' }}
                                  >
                                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E3A8A' }}>{crit.ordem}</Text>
                                  </TouchableOpacity>

                                  {openOrdinalDropdown === crit.id && (
                                    <View style={{ position: 'absolute', top: 34, right: 0, width: 55, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 2, elevation: 4, zIndex: 99999 }}>
                                      {['1º', '2º', '3º', '4º'].map((num) => (
                                        <TouchableOpacity
                                          key={num}
                                          onPress={() => {
                                            handleMudarOrdem(crit.id, num);
                                            setOpenOrdinalDropdown(null);
                                          }}
                                          style={{ paddingVertical: 8, alignItems: 'center', backgroundColor: crit.ordem === num ? '#F0F5FF' : 'transparent', borderBottomWidth: num !== '4º' ? 0.5 : 0, borderBottomColor: '#E2E8F0' }}
                                        >
                                          <Text style={{ fontSize: 12, fontWeight: crit.ordem === num ? '700' : '400', color: '#334155' }}>{num}</Text>
                                        </TouchableOpacity>
                                      ))}
                                    </View>
                                  )}
                                </View>
                              )}
                            </View>
                          );
                        })}

                        {/* 3. MURAL DE INSTRUÇÕES DA LIGA (MAX 500 CARACTERES) */}
                        <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E3A8A', marginTop: 10, marginBottom: 8, textTransform: 'uppercase' }}>
                          3. Mural de Instruções do Desafio:
                        </Text>
                        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 6, borderWidth: 1, borderColor: '#CBD5E1', padding: 4 }}>
                          <TextInput
                            value={muralText}
                            onChangeText={(txt) => { if (txt.length <= 500) setMuralText(txt); }}
                            placeholder="Digite as regras, valores em dinheiro, diretrizes das fotos comprobatórias, etc..."
                            placeholderTextColor="#94A3B8"
                            multiline={true}
                            numberOfLines={4}
                            style={{ minHeight: 80, paddingHorizontal: 8, paddingVertical: 6, fontSize: 13, color: '#334155', textAlignVertical: 'top' }}
                          />
                          <Text style={{ fontSize: 11, textAlign: 'right', color: muralText.length >= 450 ? '#EF4444' : '#94A3B8', fontWeight: '600', paddingRight: 4, paddingBottom: 2 }}>
                            {muralText.length} / 500 caract.
                          </Text>
                        </View>

                      </View>
                    )}

                    {/* 🔒 TRAVA LÓGICA: SÓ EXIBE AS REGRAS SE A ATIVIDADE ESTIVER HABILITADA */}
                    {enabledActivities[selectedRuleTab] && (
                      <>
                        <ModalidadeRegras selectedRuleTab={selectedRuleTab} states={getModalidadeStates()} />
                        <ModalidadeRegrasKM selectedRuleTab={selectedRuleTab} states={getModalidadeKmStates()} />
                        <ModalidadeRegrasTempo selectedRuleTab={selectedRuleTab} states={getModalidadeTempoStates()} />
                        <ModalidadeRegrasPassos selectedRuleTab={selectedRuleTab} states={getModalidadePassosStates()} />
                      </>
                    )}
                  </View>
                </ScrollView>

                {/* 💾 BOTÃO MESTRE UNIFICADO: SALVAR TODAS AS REGRAS DA LIGA (FIXO NA BASE) */}
                <TouchableOpacity
                  onPress={handleSaveLeagueRules}
                  style={{
                    backgroundColor: '#1E3A8A',
                    paddingVertical: 14,
                    borderRadius: 8,
                    alignItems: 'center',
                    marginTop: 12,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: -2 },
                    shadowOpacity: 0.1,
                    shadowRadius: 3,
                    elevation: 3
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700', letterSpacing: 0.5 }}>
                    SALVAR TODAS AS REGRAS
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </ScrollView>
      )}
                  {/* 📝 MODAL DE JUSTIFICATIVA DE REJEIÇÃO (ATÉ 250 CARACTERES) */}
          <Modal
            animationType="fade"
            transparent={true}
            visible={isRejectModalOpen}
            onRequestClose={() => !isSubmittingReject && setIsRejectModalOpen(false)}
          >
            <View style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.65)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
              <View style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: 420, borderRadius: 12, padding: 16 }}>
                <Text style={{ fontSize: 15, fontWeight: 'bold', color: '#1E3A8A', marginBottom: 6 }}>
                  Justificativa da Rejeição
                </Text>
                <Text style={{ fontSize: 12, color: '#64748B', marginBottom: 10 }}>
                  Explique ao atleta por que o treino foi rejeitado (até 250 caracteres).
                </Text>
                <TextInput
                  value={rejectReason}
                  onChangeText={(txt) => setRejectReason(txt.slice(0, 250))}
                  placeholder="Ex.: Foto ilegível ou horário incompatível com a regra da liga."
                  placeholderTextColor="#94A3B8"
                  multiline
                  numberOfLines={4}
                  maxLength={250}
                  style={{
                    minHeight: 96,
                    borderWidth: 1,
                    borderColor: '#CBD5E1',
                    borderRadius: 8,
                    padding: 10,
                    fontSize: 13,
                    color: '#0F172A',
                    textAlignVertical: 'top',
                    backgroundColor: '#F8FAFC',
                  }}
                />
                <Text style={{ fontSize: 11, color: '#64748B', textAlign: 'right', marginTop: 4, marginBottom: 12 }}>
                  {rejectReason.length}/250
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
                  <TouchableOpacity
                    disabled={isSubmittingReject}
                    onPress={() => {
                      setIsRejectModalOpen(false);
                      setRejectTargetWorkout(null);
                      setRejectReason('');
                    }}
                    style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#E2E8F0' }}
                  >
                    <Text style={{ color: '#334155', fontWeight: 'bold', fontSize: 13 }}>Cancelar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    disabled={isSubmittingReject}
                    onPress={handleConfirmRejectWorkout}
                    style={{ paddingVertical: 9, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#EF4444' }}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 13 }}>
                      {isSubmittingReject ? 'Enviando...' : 'Confirmar Rejeição'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#FAF9F6', paddingBottom: 60 },
  pageTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E3A8A', marginTop: 14, marginBottom: 4 },
  pageSubtitle: { fontSize: 12, color: '#64748B', marginBottom: 16 },
  adminCard: { backgroundColor: '#FFFFFF', padding: 16, borderRadius: 12, marginBottom: 16, borderHorizontalWidth: 1, borderColor: '#E2E8F0' },
  workoutHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  userLabel: { fontSize: 12, fontWeight: 'bold', color: '#475569' },
  userValue: { fontSize: 12, color: '#0F172A', fontWeight: '500' },
  workoutInfo: { fontSize: 13, color: '#334155', marginBottom: 4 },
  boldText: { fontWeight: 'bold', color: '#1E3A8A' },
  labelMandatory: { fontSize: 11, fontWeight: 'bold', color: '#F97316', marginTop: 10, marginBottom: 6 },
  evidenceImage: { width: '100%', height: 180, borderRadius: 8, marginTop: 4, marginBottom: 10 },
  alertText: { fontSize: 12, color: '#EF4444', fontStyle: 'italic', marginVertical: 8 },
  pointsEarned: { fontSize: 14, fontWeight: 'bold', color: '#16A34A', marginTop: 6, marginBottom: 12 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  btn: { flex: 1, paddingVertical: 10, borderRadius: 8, justifyContent: 'center', alignItems: 'center' },
  btnRejectOld: { backgroundColor: '#EF4444' },
  btnApproveOld: { backgroundColor: '#22C55E' },
  btnText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },
  emptyText: { fontSize: 12, color: '#64748B', fontStyle: 'italic', padding: 6 },
  accordionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#e2e8f0', padding: 12, borderRadius: 8, marginBottom: 14, borderWidth: 1, borderColor: '#cbd5e1' },
  accordionTitle: { fontSize: 13, fontWeight: 'bold', color: '#1e3a8a' },
  accordionArrow: { fontSize: 11, color: '#475569' },
  accordionContent: { backgroundColor: '#ffffff', borderRadius: 8, padding: 12, borderWidth: 1, borderColor: '#cbd5e1', marginBottom: 14 },
  subSectionTitle: { fontSize: 12, fontWeight: 'bold', color: '#0f172a', marginBottom: 8, paddingBottom: 2, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  requestRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  memberRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  userInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  userAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#cbd5e1' },
  userNickname: { fontSize: 13, fontWeight: '500', color: '#334155' },
  btnRow: { flexDirection: 'row', gap: 6 },
  actionBtn: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 4, justifyContent: 'center', alignItems: 'center' },
  btnAccept: { backgroundColor: '#22c55e' },
  btnReject: { backgroundColor: '#ef4444' },
  memberStatusTag: { fontSize: 11, fontWeight: 'bold', color: '#f97316', backgroundColor: '#ffedd5', paddingVertical: 2, paddingHorizontal: 6, borderRadius: 4 }
});
