import { supabase } from './supabaseClient';
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  Image,
  Modal,
  Alert,
  Share,
  Platform,
  ActivityIndicator,
  Linking
} from 'react-native';

// Importações dos novos módulos otimizados
import { calculateAge, formatDateBR, calculateSeasonDates, formatBirthDateMask } from './src/utils/dateHelpers';
import { calculateWorkoutPoints } from './services/pointsEngine';
import { handleTriggerPhoto } from './src/components/ImageService';
import CustomPicker from './src/components/CustomPicker';
import DashboardScreen from './src/screens/DashboardScreen';
import WorkoutModal from './src/components/WorkoutModal';
import FeedScreen from './src/screens/FeedScreen';
import RankingScreen from './src/screens/RankingScreen';
import AdminScreen from './src/screens/AdminScreen';
import LigasScreen from './src/screens/LigasScreen';
import ConfigScreen from './src/screens/ConfigScreen';
import NotificationsModal from './src/components/NotificationsModal';

export default function App() {
  const [session, setSession] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const fetchingSupabaseRef = React.useRef(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [genderInput, setGenderInput] = useState('Masculino');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editNickname, setEditNickname] = useState('');
  const [editBirthDate, setEditBirthDate] = useState('');
  const [editGender, setEditGender] = useState('Masculino');
  const [editAvatar, setEditAvatar] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [athletePerfScope, setAthletePerfScope] = useState('global');
  const [selectedProfileId, setSelectedProfileId] = useState(null);
  const [weightHistoryList, setWeightHistoryList] = useState([]);
  const [targetWeightValue, setTargetWeightValue] = useState('75.0');
  const [isWeightChartModalOpen, setIsWeightChartModalOpen] = useState(false);
  const [newWeightValueInput, setNewWeightValueInput] = useState('');
  const [newWeightDateInput, setNewWeightDateInput] = useState('Set/2026');
  const [isDeleteModeActive, setIsDeleteModeActive] = useState(false);
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [chartStartDateFilter, setChartStartDateFilter] = useState('Mar/2026');
  const [chartEndDateFilter, setChartEndDateFilter] = useState('Out/2026');
  const [isModalityRadarModalOpen, setIsModalityRadarModalOpen] = useState(false);
  const [selectedModalityPeriod, setSelectedModalityPeriod] = useState('Todos');
  const [isKmChartModalOpen, setIsKmChartModalOpen] = useState(false);
  const [selectedKmFilterActivity, setSelectedKmFilterActivity] = useState('Todos');
  const [selectedKmPeriod, setSelectedKmPeriod] = useState('Todos');
  const [globalSearchFilter, setGlobalSearchFilter] = useState('Todos'); // 'Todos', 'Usuários', 'Ligas'
  const [globalSearchActive, setGlobalSearchActive] = useState(false);
  const [globalUsersList, setGlobalUsersList] = useState([]);
  const [globalSearchResults, setGlobalSearchResults] = useState({ users: [], leagues: [] });
  // 🗑️ Estado para controlar o modo de exclusão de registros de peso
  const [isWeightDeleteMode, setIsWeightDeleteMode] = useState(false);

  // Pré-carrega os atletas do Supabase para viabilizar a busca por apelido
  useEffect(() => {
    async function loadUsersForSearch() {
      try {
        const { data } = await supabase.from('profiles').select('id, nickname, avatar_url');
        if (data) setGlobalUsersList(data);
      } catch (err) {
        console.log('Erro ao buscar atletas para pesquisa global:', err);
      }
    }
    loadUsersForSearch();
  }, []);

  // Executa os filtros de busca assim que o usuário digita na barra fixa
  const executeGlobalSearch = (text, currentFilter = globalSearchFilter) => {
    if (!text.trim()) {
      setGlobalSearchResults({ users: [], leagues: [] });
      setGlobalSearchActive(false);
      return;
    }

    setGlobalSearchActive(true);
    const term = text.toLowerCase();

    const matchedUsers = globalUsersList.filter(u => 
      u.nickname?.toLowerCase().includes(term)
    );

    // Busca compatível tanto com 'challenges' quanto com qualquer variável de ligas do app
    const leaguesSource = typeof challenges !== 'undefined' ? challenges : [];
    const matchedLeagues = leaguesSource.filter(l => 
      l.name?.toLowerCase().includes(term) || l.title?.toLowerCase().includes(term)
    );

    setGlobalSearchResults({
      users: currentFilter === 'Ligas' ? [] : matchedUsers,
      leagues: currentFilter === 'Usuários' ? [] : matchedLeagues
    });
  };

  // Força a atualização dos resultados se o usuário alternar as abas de filtro
  useEffect(() => {
    if (globalSearchQuery.trim()) {
      executeGlobalSearch(globalSearchQuery, globalSearchFilter);
    }
  }, [globalSearchFilter]);

  const [isTimeChartModalOpen, setIsTimeChartModalOpen] = useState(false);
  const [selectedTimePeriod, setSelectedTimePeriod] = useState('Todos');
  const [personalGoals, setPersonalGoals] = useState([]);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [newGoalText, setNewGoalText] = useState('');
  const [isAllEvidencesModalOpen, setIsAllEvidencesModalOpen] = useState(false);
  const [subAbaConfig, setSubAbaConfig] = useState('conta');
  const [accountPhone, setAccountPhone] = useState('');
  const [accountNewPassword, setAccountNewPassword] = useState('');
  const [fontSizeScale, setFontSizeScale] = useState(1);
  const [highContrast, setHighContrast] = useState(false);
  const [appLanguage, setAppLanguage] = useState('pt-BR');
  const [ratingStars, setRatingStars] = useState(5);
  const [feedbackSuggestion, setFeedbackSuggestion] = useState('');
  const [helpMessage, setHelpMessage] = useState('');

  const [currentUser, setCurrentUser] = useState({
    id: '', name: '', nickname: '', birth_date: '', age: 0, gender: 'Masculino',
    avatar: 'https://picsum.photos', isAdmin: true,
    goldMedals: 0, silverMedals: 0, bronzeMedals: 0
  });

  
  /* MUVFIT-NOTIF-STATE: ESTADOS E FUNÇÕES DE NOTIFICAÇÕES */
const [notifications, setNotifications] = useState([]);
const [isNotificationsModalOpen, setIsNotificationsModalOpen] = useState(false);

const activeUserId = currentUser?.id || session?.user?.id || null;
const unreadNotificationsCount = notifications.filter(
  (n) => !n.dismissed && !n.is_read
).length;
  
async function fetchUserNotifications(userId) {
  if (!userId) {
    setNotifications([]);
    return;
  }
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .eq('dismissed', false)
    .order('created_at', { ascending: false });

  if (!error && Array.isArray(data)) {
    setNotifications(data);
  }
}

async function handleDeleteNotification(notificationId) {
  if (!activeUserId) return;
  setNotifications((prev) => prev.filter((n) => n.id !== notificationId));
  await supabase
    .from('notifications')
    .update({ dismissed: true })
    .eq('id', notificationId)
    .eq('user_id', activeUserId);
}

useEffect(() => {
  fetchUserNotifications(activeUserId);
}, [activeUserId]);
  
  const [viewedUser, setViewedUser] = useState('');
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [challenges, setChallenges] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [feedPosts, setFeedPosts] = useState([]);
  const [pendingWorkouts, setPendingWorkouts] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState('all');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [activeChallengeId, setActiveChallengeId] = useState(null);
  const [selectedLeagueFilter, setSelectedLeagueFilter] = useState('all');
  const [isAdminContext, setIsAdminContext] = useState(true);
  const [dashSectionAdmin, setDashSectionAdmin] = useState(true);
  const [dashSectionInvites, setDashSectionInvites] = useState(true);
  const [dashSectionParticipant, setDashSectionParticipant] = useState(true);
  const [commentInputs, setCommentInputs] = useState({});
  const [isWorkoutModalOpen, setIsWorkoutModalOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState('💪 Musculação');

  const getTodayISO = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  };
   // Função definitiva integrada à coluna weight_history do perfil
  const handleRegisterWeight = async () => {
    if (!newWeightValueInput || !newWeightValueInput.trim()) {
      alert('Por favor, insira o valor do seu peso atual (kg).');
      return;
    }

    const weightNum = parseFloat(newWeightValueInput);
    if (isNaN(weightNum) || weightNum <= 0) {
      alert('Por favor, digite um número de peso válido.');
      return;
    }

    const userId = currentUser?.id;
    if (!userId) {
      alert('Sessão do usuário não encontrada.');
      return;
    }

    // Formata o período de "2026-10" para "Out/2026" de forma amigável para o gráfico
    const dateParts = (selectedWeightPeriod || new Date().toISOString().substring(0, 7)).split('-');
    const monthsArr = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const formattedPeriod = `${monthsArr[parseInt(dateParts[1], 10) - 1]}/${dateParts[0]}`;

    // 🔒 Trava de 1 registro por mês
    const jaExisteNoMes = (weightHistoryList || []).some(
      (item) => String(item.period || '').trim().toLowerCase() === formattedPeriod.toLowerCase()
    );
    if (jaExisteNoMes) {
      alert(`Já existe um peso registrado para ${formattedPeriod}. Apague o registro desse mês (marque "Habilitar Excluir Peso" e clique no "-" do ponto no gráfico) antes de adicionar um novo.`);
      return;
    }

    const metaVal =
      weightMetaInput && String(weightMetaInput).trim() !== ''
        ? parseFloat(String(weightMetaInput).replace(',', '.'))
        : null;

    const novoItem = {
      id: `w_${Date.now()}`,
      weight: weightNum,
      period: formattedPeriod,
      meta: !isNaN(metaVal) ? metaVal : null,
    };

    // Une o novo registro ao histórico que já existia na memória
    const historicoAtualizado = [...(weightHistoryList || []), novoItem];

    try {
      // Grava a lista atualizada direto na coluna JSONB do perfil do atleta
      const { error } = await supabase
        .from('profiles')
        .update({ weight_history: historicoAtualizado })
        .eq('id', userId);

      if (error) throw error;

      setWeightHistoryList(historicoAtualizado);
      if (metaVal !== null && !isNaN(metaVal)) {
        setWeightMetaInput(String(metaVal));
      }
      setNewWeightValueInput('');
      alert('Evolução de peso registrada com sucesso na sua Central do Atleta!');
    } catch (err) {
      console.error('Erro ao atualizar perfil:', err);
      alert('Falha ao salvar os dados no banco.');
    }
  };
  // 🗑️ Função para excluir um peso específico do histórico JSON do perfil
  const handleDeleteWeightItem = async (itemId) => {
    if (!itemId) return;
    const novaLista = (weightHistoryList || []).filter(item => item.id !== itemId);
    try {
      const userId = currentUser?.id;
      if (!userId) return;
      const { error } = await supabase
        .from('profiles')
        .update({ weight_history: novaLista })
        .eq('id', userId);
      if (error) throw error;
      setWeightHistoryList(novaLista);
    } catch (err) {
      console.error('Erro ao excluir registro de peso:', err);
      alert('Não foi possível excluir o registro.');
    }
  };

  const [workoutDate, setWorkoutDate] = useState(getTodayISO());
  const [startHour, setStartHour] = useState('07');
  const [startMinute, setStartMinute] = useState('00');
  const [endHour, setEndHour] = useState('08');
  const [endMinute, setEndMinute] = useState('00');
  const [kmInput, setKmInput] = useState('');
  const [workoutCaption, setWorkoutCaption] = useState('');
  const [selectedWeightPeriod, setSelectedWeightPeriod] = useState(new Date().toISOString().substring(0, 7));
  const [weightMetaInput, setWeightMetaInput] = useState('');
  const [photoStart, setPhotoStart] = useState(null);
  const [photoEvidence, setPhotoEvidence] = useState(null);
  const [photoEnd, setPhotoEnd] = useState(null);

  const [isCreateChallengeOpen, setIsCreateChallengeOpen] = useState(false);
  const [newChallengeTitle, setNewChallengeTitle] = useState('');
  const [newChallengeCode, setNewChallengeCode] = useState('');
  const [hasCapToggle, setHasCapToggle] = useState(false);
  const [newChallengeCap, setNewChallengeCap] = useState('22000');
  const [newChallengePeriod, setNewChallengePeriod] = useState('Monthly');

  const [expandedSec1, setExpandedSec1] = useState(true);
  const [expandedSec2, setExpandedSec2] = useState(false);
  const [expandedSec3, setExpandedSec3] = useState(false);
  const [expandedSec4, setExpandedSec4] = useState(false);

  const [manualSelectedAthleteId, setManualSelectedAthleteId] = useState('');
  const [manualActivity, setManualActivity] = useState('💪 Musculação');
  const [manualRankingPts, setManualRankingPts] = useState('');
  const [manualBankPts, setManualBankPts] = useState('');
  const [manualSteps, setManualSteps] = useState('');
  const [checkBonusInquebravel, setCheckBonusInquebravel] = useState(false);
  const [checkBonusDesperta, setCheckBonusDesperta] = useState(false);

  const [isAdvancedRulesModalOpen, setIsAdvancedRulesModalOpen] = useState(false);
  const [selectedConfigChallengeId, setSelectedConfigChallengeId] = useState(null);
  const [selectedConfigActivity, setSelectedConfigActivity] = useState('🏛️ Base da Liga');

  const [leaguePeriod, setLeaguePeriod] = useState('Monthly');

  const [dailyStepsConfig, setDailyStepsConfig] = useState({
    enabled: true, enableRankingScore: true, manualStepsInput: '10000', multiplier: '0.5'
  });

  const [bonusConfig, setBonusConfig] = useState({
    inquebravelEnabled: true, inquebravelDays: '3', inquebravelPts: '5000',
    despertaEnabled: true, despertaLimitTime: '08:00', despertaPts: '3000'
  });

    const [modalitySettings, setModalitySettings] = useState({
    '💪 Musculação': { enabled: true },
    '🏋️ Crossfit / Funcional': { enabled: true },
    '🔥 Aeróbico': { enabled: true },
    '🏃 Corrida': { enabled: true },
    '🚶 Caminhada': { enabled: true },
    '🚴 Bike': { enabled: true },
    '🥋 Lutas / Esportes Individuais': { enabled: true },
    '⚽ Esportes Coletivos': { enabled: true },
    '👣 Passos Diários': { enabled: true }
  });

  const [tiebreakers, setTiebreakers] = useState([
    { id: 'dailySteps', label: 'Passos Diários', enabled: true, order: 1 },
    { id: 'bankPoints', label: 'Banco de Pontos', enabled: true, order: 2 }
  ]);
  useEffect(() => {
    let isMounted = true;
    let subscription = null;

    async function initApp() {
      try {
        if (!supabase || !supabase.auth) {
          if (isMounted) setLoadingAuth(false);
          return;
        }
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        if (isMounted) {
          setSession(currentSession);
          if (currentSession) {
            await fetchUserProfile(currentSession.user.id, currentSession.user.email);
            await fetchDataFromSupabase();
          }
          setLoadingAuth(false);
        }

        const { data: authListener } = supabase.auth.onAuthStateChange(async (event, newSession) => {
          if (!isMounted) return;
          if (event === 'INITIAL_SESSION') return; // Evita duplicar o carregamento inicial
          setSession(newSession);
          if (newSession && event === 'SIGNED_IN') {
            await fetchUserProfile(newSession.user.id, newSession.user.email);
            await fetchDataFromSupabase();
          } else if (event === 'SIGNED_OUT') {
            setCurrentUser({ id: '', name: '', nickname: '' });
          }
        });
        subscription = authListener?.subscription;
      } catch (e) {
        console.log('Erro na inicialização:', e);
        if (isMounted) setLoadingAuth(false);
      }
    }

    initApp();
    return () => {
      isMounted = false;
      if (subscription) subscription.unsubscribe();
    };
  }, []);

  async function fetchUserProfile(userId, userEmail) {
    try {
      const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
      const fallbackStringName = userEmail && typeof userEmail === 'string' ? userEmail.split('@')[0] : 'Atleta';

      if (data) {
        let formattedDate = '';
        if (data.birth_date) {
          const parts = data.birth_date.split('-');
          if (parts.length === 3) formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
        }
        const computedAge = formattedDate ? calculateAge(formattedDate) : 0;
        const loadedUser = {
          id: String(data.id),
          name: String(data.full_name || fallbackStringName),
          nickname: String(data.nickname || data.full_name || fallbackStringName),
          birth_date: formattedDate,
          age: computedAge,
          gender: String(data.gender || 'Masculino'),
          avatar: String(data.avatar_url || `https://picsum.photos/seed/${data.id}/200/200`),
          isAdmin: true,
          goldMedals: 0, silverMedals: 0, bronzeMedals: 0
        };
        setCurrentUser(loadedUser);
      } else {
        const fallbackUser = {
          id: String(userId),
          name: String(fallbackStringName),
          nickname: String(fallbackStringName),
          birth_date: '',
          age: 0,
          gender: 'Masculino',
          avatar: `https://picsum.photos/seed/${userId}/200/200`,
          isAdmin: true,
          goldMedals: 0, silverMedals: 0, bronzeMedals: 0
        };
        setCurrentUser(fallbackUser);
      }
    } catch (err) {
      console.log('Erro ao buscar perfil:', err);
    }
  }
  // 🎯 GATILHO DE SINCRONIZAÇÃO DEFINITIVO (RESPEITA MODO VISITANTE)
  useEffect(() => {
    let active = true;

    const puxarPesosDoPerfilAlvo = async () => {
      const targetUserId = selectedProfileId || currentUser?.id;
      if (!targetUserId) return;

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('weight_history')
          .eq('id', targetUserId)
          .maybeSingle();

        if (!active || error || !data) return;

        const parsed = typeof data.weight_history === 'string'
          ? JSON.parse(data.weight_history)
          : data.weight_history;

        if (Array.isArray(parsed)) {
          setWeightHistoryList(parsed);
          const lastMeta = [...parsed].reverse().find(w => w && w.meta != null && w.meta !== '');
          if (lastMeta) setWeightMetaInput(String(lastMeta.meta));
          else setWeightMetaInput('');
        } else {
          setWeightHistoryList([]);
          setWeightMetaInput('');
        }
      } catch (err) {
        console.log('Erro na leitura do histórico de peso:', err);
      }
    };

    puxarPesosDoPerfilAlvo();
    return () => {
      active = false;
    };
  }, [selectedProfileId, currentUser?.id]);
  async function fetchDataFromSupabase() {
    if (fetchingSupabaseRef.current) return;
fetchingSupabaseRef.current = true;
    try {
          
           // Busca em tempo real da tabela nova challenges_v2
       const { data: challengesData, error: challengesError } = await supabase
      .from('challenges_v2')
      .select('*')
      .order('created_at', { ascending: true });

    if (!challengesError && challengesData) {
      // Força a conversão do ID para texto comum para manter compatibilidade absoluta com o app
      const mappedChallenges = challengesData.map(liga => ({
        ...liga,
        id: String(liga.id),
        created_by: liga.creator_id || liga.created_by,
        creator_id: liga.creator_id || liga.created_by
      }));

      setChallenges(mappedChallenges);

      if (mappedChallenges.length > 0 && !activeChallengeId) {
        setActiveChallengeId(mappedChallenges[0].id);
      }
    } else {
      setChallenges([]);
    }

    // DOWNLOAD EM TEMPO REAL: Busca as solicitações de membros de ligas
    const { data: reqMembersData } = await supabase
      .from('league_memberships')
      .select('*');
    
    // DOWNLOAD EM TEMPO REAL: Busca as solicitações de atletas para os desafios
    const { data: reqChallengesData } = await supabase
      .from('challenge_applications')
      .select('*');

      const { data: membersData } = await supabase.from('memberships').select('*');
    const normalizedLeagueMemberships = Array.isArray(reqMembersData)
      ? reqMembersData
          .filter((m) => m && m.league_id)
          .map((m) => ({
            ...m,
            challenge_id: m.challenge_id ?? m.league_id,
          }))
      : [];
    const fallbackMembers = Array.isArray(membersData) ? membersData : [];
    setMemberships(
      normalizedLeagueMemberships.length > 0 ? normalizedLeagueMemberships : fallbackMembers
    );
      const { data: feedData } = await supabase.from('feed_posts').select('*');
      if (feedData) setFeedPosts(feedData);
      const { data: pendingData, error: pendingError } = await supabase
        .from('pending_workouts')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      if (!pendingError && pendingData) setPendingWorkouts(pendingData);
    } catch (err) {
      console.log('Erro ao carregar do Supabase:', err);
    } finally {
  fetchingSupabaseRef.current = false;
}
  }

  async function handleSignOut() {
    try {
      await supabase.auth.signOut();
      setSession(null);
    } catch (err) {
      Alert.alert('Erro', 'Não foi possível fechar a sessão.');
    }
  }

  const [workoutSubmitting, setWorkoutSubmitting] = useState(false);

 async function handleSaveWorkout(selectedLeagueIds = [], workoutMeta = {}) {
  const showMsg = (titulo, msg) => {
    if (Platform.OS === 'web') {
      window.alert(`${titulo}\n\n${msg}`);
    } else {
      Alert.alert(titulo, msg);
    }
  };

  if (!photoEvidence) {
    showMsg('Erro', 'É obrigatório tirar uma foto como evidência do seu exercício!');
    return;
  }

  const targetLeagueIds =
    Array.isArray(selectedLeagueIds) && selectedLeagueIds.length > 0
      ? selectedLeagueIds
      : activeChallengeId
      ? [activeChallengeId]
      : [];

  if (targetLeagueIds.length === 0) {
    showMsg('Erro', 'Selecione pelo menos uma liga para enviar o treino.');
    return;
  }

  // 📅 Validação de data e trava de temporada encerrada
  if (!workoutDate || typeof workoutDate !== 'string') {
    showMsg('Data Inválida', 'Informe uma data válida para o treino.');
    return;
  }

  const hoje = new Date();
  const mesAnoAtual = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
  const mesAnoTreino = workoutDate.slice(0, 7); // "AAAA-MM"

  const ligasTemporadaEncerrada = targetLeagueIds
    .map((id) => (challenges || []).find((c) => String(c.id) === String(id)))
    .filter((leagueObj) => {
      if (!leagueObj) return false;

      const inicioTemporada =
        leagueObj.season_start ||
        leagueObj.start_date ||
        leagueObj.rules?.base?.seasonStart ||
        leagueObj.rules?.seasonStart ||
        null;

      if (inicioTemporada && typeof inicioTemporada === 'string') {
        return workoutDate < inicioTemporada.slice(0, 10);
      }

      return mesAnoTreino < mesAnoAtual;
    });

  if (ligasTemporadaEncerrada.length > 0) {
    const nomesLigas = ligasTemporadaEncerrada
      .map((l) => l.title || l.name || 'Liga')
      .join(', ');
    showMsg(
      'Temporada Encerrada',
      `Não é possível enviar este treino (${workoutDate}) para: ${nomesLigas}. A temporada referente a essa data já terminou.`
    );
    return;
  }

  // Extrai os metadados enviados pelo WorkoutModal.js
  const startTime = workoutMeta?.startTime || `${startHour}:${startMinute}`;
  const endTime = workoutMeta?.endTime || `${endHour}:${endMinute}`;
  const durationMinutes = Number(workoutMeta?.durationMinutes) || 0;
  const photoEvidence2 =
    workoutMeta?.photoEvidence2 && typeof workoutMeta.photoEvidence2 === 'string'
      ? workoutMeta.photoEvidence2
      : null;
  const photoEvidence3 =
    workoutMeta?.photoEvidence3 && typeof workoutMeta.photoEvidence3 === 'string'
      ? workoutMeta.photoEvidence3
      : null;

  setWorkoutSubmitting(true);
  try {
    const defaultPoints = calculateWorkoutPoints(selectedActivity, kmInput);
    // 🔄 Busca histórico recente do atleta na tabela pending_workouts para calcular "O Inquebrável"
    const { data: userHistory } = await supabase
      .from('pending_workouts')
      .select('challenge_id, date, status')
      .eq('user_id', currentUser.id)
      .in('status', ['approved', 'pending']);

    // Função auxiliar para contar dias seguidos terminando na data do treino atual
    const calcularDiasSeguidos = (leagueId, dataTreinoISO) => {
      const datasUnicas = new Set(
        (userHistory || [])
          .filter((item) => String(item.challenge_id) === String(leagueId) && item.date)
          .map((item) => String(item.date).slice(0, 10))
      );
      datasUnicas.add(dataTreinoISO.slice(0, 10));

      let streak = 0;
      const cursor = new Date(`${dataTreinoISO.slice(0, 10)}T12:00:00`);
      while (true) {
        const y = cursor.getFullYear();
        const m = String(cursor.getMonth() + 1).padStart(2, '0');
        const d = String(cursor.getDate()).padStart(2, '0');
        const iso = `${y}-${m}-${d}`;
        if (datasUnicas.has(iso)) {
          streak += 1;
          cursor.setDate(cursor.getDate() - 1);
        } else {
          break;
        }
      }
      return streak;
    };

// Função que calcula os pontos base de TODAS as modalidades (lendo exatamente rules.modalidades)
    const calcularPontosModalidade = (leagueObj, activityName, mins, km) => {
      const rules = leagueObj?.rules;
      if (!rules?.modalidades) {
        console.log('⚠️ rules.modalidades ausente em leagueObj:', leagueObj);
        return 0;
      }

      const enabledMap = rules.enabledActivities || {};
      const m = rules.modalidades;
      const normalizar = (txt) =>
        String(txt || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();

      const nome = normalizar(activityName);
      const tempo = Number(mins) || 0;
      const dist = Number(km) || 0;

      const avaliarSteps = (stepsList, valor) => {
        if (!Array.isArray(stepsList)) return 0;
        let maxPts = 0;
        for (const step of stepsList) {
          const pts = parseFloat(step.pts) || 0;
          const v1 = parseFloat(step.t1 ?? step.k1) || 0;
          const v2 = parseFloat(step.t2 ?? step.k2) || 0;
          const type = normalizar(step.type);

          if (type.includes('entre') && valor >= v1 && valor <= v2) {
            if (pts > maxPts) maxPts = pts;
          } else if ((type.includes('acima') || type.includes('maior')) && valor >= v1) {
            if (pts > maxPts) maxPts = pts;
          } else if ((type.includes('abaixo') || type.includes('menor')) && valor <= v1) {
            if (pts > maxPts) maxPts = pts;
          }
        }
        return maxPts;
      };

      const avaliarProporcional = (enabled, minVal, basePts, valor) => {
        if (!enabled) return 0;
        const minimo = parseFloat(minVal) || 0;
        const pontos = parseFloat(basePts) || 0;
        if (minimo > 0 && valor >= minimo) {
          return Math.round((valor / minimo) * pontos);
        }
        return 0;
      };

      if (nome.includes('musculacao')) {
        if (enabledMap['Musculação'] === false || !m.Musculacao) return 0;
        const c = m.Musculacao;
        let pts = 0;
        if (c.muscTempoMinEnabled) pts = Math.max(pts, avaliarProporcional(true, c.muscTempoMinMinutes, c.muscTempoMinPoints, tempo));
        if (c.muscStepEnabled) pts = Math.max(pts, avaliarSteps(c.muscStepsList, tempo));
        return pts;
      }

      if (nome.includes('crossfit') || nome.includes('funcional')) {
        if (enabledMap['Crossfit'] === false || !m.Crossfit) return 0;
        const c = m.Crossfit;
        let pts = 0;
        if (c.crossTempoMinEnabled) pts = Math.max(pts, avaliarProporcional(true, c.crossTempoMinMinutes, c.crossTempoMinPoints, tempo));
        if (c.crossStepEnabled) pts = Math.max(pts, avaliarSteps(c.crossStepsList, tempo));
        return pts;
      }

      if (nome.includes('aerobico')) {
        if (enabledMap['Aeróbico'] === false || !m.Aerobico) return 0;
        const c = m.Aerobico;
        let pts = 0;
        if (c.aeroTempoMinEnabled) pts = Math.max(pts, avaliarProporcional(true, c.aeroTempoMinMinutes, c.aeroTempoMinPoints, tempo));
        if (c.aeroStepEnabled) pts = Math.max(pts, avaliarSteps(c.aeroStepsList, tempo));
        return pts;
      }

      if (nome.includes('corrida')) {
        if (enabledMap['Corrida'] === false || !m.Corrida) return 0;
        const c = m.Corrida;
        let pts = 0;
        if (c.corrTempoMinEnabled) pts = Math.max(pts, avaliarProporcional(true, c.corrTempoMinMinutes, c.corrTempoMinPoints, tempo));
        if (c.corrStepTempoEnabled) pts = Math.max(pts, avaliarSteps(c.corrTimeStepsList, tempo));
        if (c.corrKmMinEnabled) pts = Math.max(pts, avaliarProporcional(true, c.corrKmMinDistance, c.corrKmMinPoints, dist));
        if (c.corrStepKmEnabled) pts = Math.max(pts, avaliarSteps(c.corrKmStepsList, dist));
        return pts;
      }

      if (nome.includes('caminhada')) {
        if (enabledMap['Caminhada'] === false || !m.Caminhada) return 0;
        const c = m.Caminhada;
        let pts = 0;
        if (c.camiTempoMinEnabled) pts = Math.max(pts, avaliarProporcional(true, c.camiTempoMinMinutes, c.camiTempoMinPoints, tempo));
        if (c.camiStepTempoEnabled) pts = Math.max(pts, avaliarSteps(c.camiTimeStepsList, tempo));
        if (c.camiKmMinEnabled) pts = Math.max(pts, avaliarProporcional(true, c.camiKmMinDistance, c.camiKmMinPoints, dist));
        if (c.camiStepKmEnabled) pts = Math.max(pts, avaliarSteps(c.camiKmStepsList, dist));
        return pts;
      }

      if (nome.includes('bike') || nome.includes('ciclismo')) {
        if (enabledMap['Bike'] === false || !m.Bike) return 0;
        const c = m.Bike;
        let pts = 0;
        if (c.bikeTempoMinEnabled) pts = Math.max(pts, avaliarProporcional(true, c.bikeTempoMinMinutes, c.bikeTempoMinPoints, tempo));
        if (c.bikeStepTempoEnabled) pts = Math.max(pts, avaliarSteps(c.bikeTimeStepsList, tempo));
        if (c.bikeKmMinEnabled) pts = Math.max(pts, avaliarProporcional(true, c.bikeKmMinDistance, c.bikeKmMinPoints, dist));
        if (c.bikeStepKmEnabled) pts = Math.max(pts, avaliarSteps(c.bikeKmStepsList, dist));
        return pts;
      }

      if (nome.includes('lutas') || nome.includes('individual') || nome.includes('individuais')) {
        if (enabledMap['Lutas'] === false || !m.Lutas) return 0;
        const c = m.Lutas;
        return avaliarProporcional(c.lutasTempoMinEnabled, c.lutasTempoMinMinutes, c.lutasTempoMinPoints, tempo);
      }

      if (nome.includes('coletivo') || nome.includes('futebol') || nome.includes('volei') || nome.includes('basquete')) {
        if (enabledMap['Esportes Coletivos'] === false || !m.EsportesColetivos) return 0;
        const c = m.EsportesColetivos;
        return avaliarProporcional(c.coletivosTempoMinEnabled, c.coletivosTempoMinMinutes, c.coletivosTempoMinPoints, tempo);
      }

      if (nome.includes('passos')) {
        if (enabledMap['Passos Diários'] === false || !m.PassosDiarios?.passosMultEnabled) return 0;
        const multValue = parseFloat(m.PassosDiarios.passosMultValue) || 0;
        return Math.round(dist * multValue);
      }

      return 0;
    };
    const recordsToInsert = targetLeagueIds.map((leagueId) => {
      const leagueObj = (challenges || []).find((c) => String(c.id) === String(leagueId));
    let leaguePoints = calcularPontosModalidade(
        leagueObj,
        selectedActivity,
        durationMinutes,
        kmInput ? parseFloat(kmInput) : 0
      );

      // Regra específica de Passos Diários por liga
      if (selectedActivity.includes('Passos Diários')) {
        const isActivityEnabled =
          !leagueObj?.rules?.enabledActivities ||
          leagueObj.rules.enabledActivities['Passos Diários'] !== false;
        const multEnabled = !!leagueObj?.rules?.modalidades?.PassosDiarios?.passosMultEnabled;
        const multValue = parseFloat(leagueObj?.rules?.modalidades?.PassosDiarios?.passosMultValue) || 0;
        const stepsCount = kmInput ? parseFloat(kmInput) : 0;

        if (isActivityEnabled && multEnabled) {
          leaguePoints = Math.round(stepsCount * multValue);
        } else {
          leaguePoints = 0;
        }
      }
      
// 🌅 1. Bônus "O Desperta" (SOMENTE se o Admin habilitou + atleta cumpriu o horário)
      const baseRules = leagueObj?.rules?.base || {};
      let bonusDesperta = 0;
      const despertaEnabled = baseRules.bonusDespertaEnabled === true;
      const despertaHour = String(baseRules.bonusDespertaHour || '05').padStart(2, '0');
      const despertaMin = String(baseRules.bonusDespertaMin || '00').padStart(2, '0');
      const despertaLimit = `${despertaHour}:${despertaMin}`;
      const despertaPts = parseFloat(baseRules.bonusDespertaPoints) || 0;

      if (despertaEnabled && despertaPts > 0 && startTime && startTime <= despertaLimit) {
        bonusDesperta = despertaPts;
      }

      // 🔥 2. Bônus "O Inquebrável" (SOMENTE se o Admin habilitou + atleta bateu os X dias seguidos)
      let bonusInquebravel = 0;
      const inquebravelEnabled = baseRules.bonusInquebravelEnabled === true;
      const inquebravelDays = parseInt(baseRules.bonusInquebravelDays, 10) || 0;
      const inquebravelPts = parseFloat(baseRules.bonusInquebravelPoints) || 0;

      if (inquebravelEnabled && inquebravelDays > 0 && inquebravelPts > 0) {
        const diasSeguidos = calcularDiasSeguidos(leagueId, workoutDate);
        if (diasSeguidos > 0 && diasSeguidos % inquebravelDays === 0) {
          bonusInquebravel = inquebravelPts;
        }
      }

      const totalPoints = leaguePoints + bonusDesperta + bonusInquebravel;
      return {
        user_id: currentUser.id,
        challenge_id: leagueId,
        user_name: currentUser.name || 'Atleta',
        user_nickname: currentUser.nickname || '',
        user_avatar: currentUser.avatar || 'https://picsum.photos/200',
        activity: selectedActivity,
        date: workoutDate,
        start_time: startTime,
        end_time: endTime,
        duration_minutes: durationMinutes,
        caption: workoutCaption,
        km_distance: kmInput ? parseFloat(kmInput) : 0,
        evidence_url: photoEvidence && typeof photoEvidence === 'string' ? photoEvidence : 'https://picsum.photos/200',
        evidence_url_2: photoEvidence2,
        evidence_url_3: photoEvidence3,
        bonus_desperta: bonusDesperta,
        bonus_inquebravel: bonusInquebravel,
        points_computed: totalPoints,
        status: 'pending'
      };
    });

    const { error } = await supabase.from('pending_workouts').insert(recordsToInsert);

    if (error) {
      showMsg('Erro no Banco!', error.message || JSON.stringify(error));
      return;
    }

    showMsg(
      'Sucesso!',
      targetLeagueIds.length > 1
        ? `Treino enviado para ${targetLeagueIds.length} ligas! Aguardando validação do Admin.`
        : 'Treino enviado com sucesso! Aguardando validação.'
    );
    setWorkoutCaption('');
    setKmInput('');
    setPhotoEvidence(null);
    setIsWorkoutModalOpen(false);
    if (typeof fetchDataFromSupabase === 'function') {
      await fetchDataFromSupabase();
    }
  } catch (err) {
    showMsg('Erro Inesperado', err?.message || 'Não foi possível salvar o seu exercício.');
  } finally {
    setWorkoutSubmitting(false);
  }
}
  async function handleLikePost(postId) {
  try {
    const post = (feedPosts || []).find(p => String(p.id) === String(postId));
    if (!post) return;

    const currentLikes = Number(post.likes_count ?? post.likes ?? 0);
    const newLikesCount = currentLikes + 1;

    const { error } = await supabase
      .from('feed_posts')
      .update({ likes_count: newLikesCount })
      .eq('id', post.id);

    if (error) {
      console.log('Erro ao curtir no Supabase:', error);
      return;
    }

    setFeedPosts(prev =>
      (prev || []).map(p =>
        String(p.id) === String(postId) ? { ...p, likes_count: newLikesCount } : p
      )
    );
  } catch (err) {
    console.log(err);
  }
}
  async function handleAddComment(postId, commentText) {
    try {
      const post = feedPosts.find(p => p.id === postId);
      if (!post) return;
      const newCommentObj = {
        user_name: String(currentUser.nickname || currentUser.name || 'Atleta'),
        text: commentText.trim(),
        created_at: new Date().toISOString()
      };
      const updatedComments = [...(post.comments || []), newCommentObj];
      const { error } = await supabase.from('feed_posts').update({ comments: updatedComments }).eq('id', postId);
      if (!error) {
        setFeedPosts(feedPosts.map(p => p.id === postId ? { ...p, comments: updatedComments } : p));
      }
    } catch (err) {
      console.log(err);
    }
  }
  async function handleAuthAction() {
    if (!emailInput.trim() || !passwordInput.trim()) {
      Alert.alert('Atenção', 'Preencha E-mail e Senha para continuar.');
      return;
    }
    setAuthSubmitting(true);
    try {
      if (isSignUp) {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: emailInput.trim(),
          password: passwordInput.trim(),
        });
        if (authError) {
          Alert.alert('Erro no Cadastro', authError.message);
          return;
        }
        Alert.alert('Sucesso!', 'Conta criada. Faça o login para acessar.');
        setIsSignUp(false);
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: emailInput.trim(),
          password: passwordInput.trim(),
        });
        if (error) {
          Alert.alert('Erro no Login', 'E-mail ou senha incorretos.');
        } else if (data.session) {
          setSession(data.session);
          await fetchUserProfile(data.session.user.id, data.session.user.email);
          await fetchDataFromSupabase();
        }
      }
    } catch (err) {
      Alert.alert('Erro Inesperado', 'Ocorreu um erro de conexão.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  if (loadingAuth) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#f97316" />
        <Text style={styles.loadingText}>A carregar MuvFit...</Text>
      </View>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={styles.authContainer}>
        <ScrollView contentContainerStyle={styles.authScroll}>
          <Text style={styles.brandTitleCenter}>MUVFIT</Text>
          <Text style={styles.brandSubtitleCenter}>Mizan Soluções Técnicas</Text>

          <View style={styles.authCard}>
            <Text style={styles.authCardTitle}>
              {isSignUp ? 'Criar Nova Conta' : 'Aceder à Plataforma'}
            </Text>

            {isSignUp && (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="Nome Completo"
                  value={fullNameInput}
                  onChangeText={setFullNameInput}
                />
                <View style={styles.genderRow}>
                  <TouchableOpacity
                    style={[styles.genderChip, genderInput === 'Masculino' && styles.genderChipActive]}
                    onPress={() => setGenderInput('Masculino')}
                  >
                    <Text style={[styles.genderText, genderInput === 'Masculino' && styles.genderTextActive]}>Masculino</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.genderChip, genderInput === 'Feminino' && styles.genderChipActive]}
                    onPress={() => setGenderInput('Feminino')}
                  >
                    <Text style={[styles.genderText, genderInput === 'Feminino' && styles.genderTextActive]}>Feminino</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            <TextInput
              style={styles.input}
              placeholder="E-mail"
              keyboardType="email-address"
              autoCapitalize="none"
              value={emailInput}
              onChangeText={setEmailInput}
            />
            <TextInput
              style={styles.input}
              placeholder="Palavra-passe"
              secureTextEntry
              value={passwordInput}
              onChangeText={setPasswordInput}
            />

            <TouchableOpacity style={styles.primaryBtn} onPress={handleAuthAction} disabled={authSubmitting}>
              {authSubmitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.primaryBtnText}>{isSignUp ? 'CADASTRAR CONTA' : 'ENTRAR NO MUVFIT'}</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.toggleAuthBtn} onPress={() => setIsSignUp(!isSignUp)}>
              <Text style={styles.toggleAuthText}>
                {isSignUp ? 'Já tem conta? Faça Login' : 'Não tem conta? Registe-se gratuitamente'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topHeader}>
        <View style={styles.brandRow}>
          <View>
            <Text style={styles.brandTitle}>MUVFIT</Text>
            <Text style={styles.brandSubtitle}>Mizan Soluções Técnicas</Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleSignOut}>
            <Text style={styles.logoutBtnText}>🚪 SAIR</Text>
          </TouchableOpacity>
        </View>

             {/* 🔍 BARRA FIXA DE PESQUISA GLOBAL (DENTRO DO CABEÇALHO AZUL) */}
        <TextInput
          style={{
            width: '100%',
            height: 38,
            backgroundColor: '#FFFFFF',
            borderRadius: 8,
            paddingHorizontal: 12,
            marginTop: 4,
            fontSize: 13,
            color: '#1E293B',
            borderWidth: 1,
            borderColor: '#CBD5E1',
          }}
          placeholder="🔍 Pesquisar Atletas ou Ligas..."
          placeholderTextColor="#94a3b8"
          value={globalSearchQuery}
          onChangeText={(text) => {
            setGlobalSearchQuery(text);
            if (typeof executeGlobalSearch === 'function') {
              executeGlobalSearch(text, globalSearchFilter);
            }
          }}
        />
                        {globalSearchActive && (
            <View style={{
              position: 'fixed',
              top: 145, // Fixa a altura milimétrica abaixo da barra branca
              left: 16,
              right: 16,
              backgroundColor: '#FFFFFF',
              borderRadius: 12,
              padding: 14,
              borderWidth: 1,
              borderColor: '#E2E8F0',
              zIndex: 999999, // Força o empilhamento máximo sobre qualquer tela branca
              elevation: 99, // Projeta sombra master no Android
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: 0.35,
              shadowRadius: 6.68,
            }}>

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', paddingBottom: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#1E3A8A' }}>Resultados Encontrados</Text>
                <TouchableOpacity 
                  style={{ backgroundColor: '#FEE2E2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}
                  onPress={() => {
                    setGlobalSearchQuery('');
                    setGlobalSearchActive(false);
                  }}
                >
                  <Text style={{ fontSize: 11, color: '#EF4444', fontWeight: 'bold' }}>Fechar X</Text>
                </TouchableOpacity>
              </View>

              {/* Abas de Filtros de Tags */}
              <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
                {['Todos', 'Usuários', 'Ligas'].map((filterName) => (
                  <TouchableOpacity
                    key={filterName}
                    style={{
                      flex: 1,
                      paddingVertical: 6,
                      borderRadius: 6,
                      backgroundColor: globalSearchFilter === filterName ? '#1E3A8A' : '#F1F5F9',
                      alignItems: 'center',
                      borderWidth: 1,
                      borderColor: '#E2E8F0'
                    }}
                    onPress={() => setGlobalSearchFilter(filterName)}
                  >
                    <Text style={{ fontSize: 11, fontWeight: 'bold', color: globalSearchFilter === filterName ? '#FFFFFF' : '#64748B' }}>
                      {filterName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Resultados Roláveis */}
              <ScrollView style={{ maxHeight: 200, width: '100%' }} nestedScrollEnabled={true}>
                {(globalSearchResults?.leagues || []).map((liga) => (
                  <TouchableOpacity 
                    key={liga.id} 
                    style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}
                    onPress={() => {
                      setActiveChallengeId(liga.id);
                      setCurrentScreen('ranking');
                      setGlobalSearchQuery('');
                      setGlobalSearchActive(false);
                    }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#334155' }}>🏆 {liga.name || liga.title}</Text>
                    <Text style={{ fontSize: 11, color: '#F97316', fontWeight: 'bold' }}>Ver Ranking →</Text>
                  </TouchableOpacity>
                ))}

                {(globalSearchResults?.users || []).map((user) => (
                  <TouchableOpacity 
                    key={user.id} 
                    style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' }}
                    onPress={() => {
                      setSelectedProfileId(user.id);
                      setCurrentScreen('atleta');
                      setGlobalSearchQuery('');
                      setGlobalSearchActive(false);
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Image source={{ uri: user.avatar_url || 'https://placeholder.com' }} style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#CBD5E1' }} />
                      <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#334155' }}> {user.nickname || 'Atleta'}</Text>
                    </View>
                    <Text style={{ fontSize: 11, color: '#1E3A8A', fontWeight: 'bold' }}>Ver Perfil →</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>

           {currentScreen === 'dashboard' && (
        <DashboardScreen
          currentUser={currentUser}
          athletePerfScope={athletePerfScope}
          setAthletePerfScope={setAthletePerfScope}
          tiebreakers={tiebreakers}
          setIsWeightChartModalOpen={setIsWeightChartModalOpen}
          setIsKmChartModalOpen={setIsKmChartModalOpen}
          setIsTimeChartModalOpen={setIsTimeChartModalOpen}
          setIsModalityRadarModalOpen={setIsModalityRadarModalOpen}
          personalGoals={personalGoals}
          setIsGoalModalOpen={setIsGoalModalOpen}
          challenges={challenges}
          selectedLeagueFilter={selectedLeagueFilter}
          setSelectedLeagueFilter={setSelectedLeagueFilter}
        />
      )}

      {currentScreen === 'feed' && (
        <FeedScreen
          feedPosts={feedPosts}
          currentUser={currentUser}
          commentInputs={commentInputs}
          setCommentInputs={setCommentInputs}
          handleLikePost={handleLikePost}
          handleAddComment={handleAddComment}
          challenges={challenges}
          memberships={memberships}
          activeChallengeId={activeChallengeId}
          setActiveChallengeId={setActiveChallengeId}
        />
      )}
      {currentScreen === 'ranking' && (
        <RankingScreen
          memberships={memberships}
          currentUser={currentUser}
          activeChallengeId={activeChallengeId}
          setActiveChallengeId={setActiveChallengeId}
          challenges={challenges}
          onNavigateToProfile={(targetUserId) => {
            setSelectedProfileId(targetUserId);
            setCurrentScreen("atleta");
          }}
        />
      )}
          {currentScreen === 'atleta' && (
        <DashboardScreen
          currentUser={currentUser}
          athletePerfScope={athletePerfScope}
          setAthletePerfScope={setAthletePerfScope}
          tiebreakers={tiebreakers}
          setIsWeightChartModalOpen={setIsWeightChartModalOpen}
          setNewWeightValueInput={setNewWeightValueInput}
          setIsModalityRadarModalOpen={setIsModalityRadarModalOpen}
          setSelectedModalityPeriod={setSelectedModalityPeriod}
          setIsKmChartModalOpen={setIsKmChartModalOpen}
          setSelectedKmFilterActivity={setSelectedKmFilterActivity}
          setSelectedKmPeriod={setSelectedKmPeriod}
          setIsTimeChartModalOpen={setIsTimeChartModalOpen}
          setSelectedTimePeriod={setSelectedTimePeriod}
          fetchDataFromSupabase={fetchDataFromSupabase}
          selectedProfileId={selectedProfileId}
          challenges={challenges}
        />
      )}

      {currentScreen === 'ligas' && (
        <LigasScreen
          challenges={challenges}
          memberships={memberships}
          currentUser={currentUser}
          setChallenges={setChallenges}
          handleSignOut={handleSignOut}
          fetchDataFromSupabase={fetchDataFromSupabase}
          setSelectedLeagueFilter={setSelectedLeagueFilter}
        />
      )}

                 {currentScreen === 'admin' && currentUser?.isAdmin && (
               <AdminScreen
          challenges={challenges}
          currentUser={currentUser}
          handleSignOut={handleSignOut}
          fetchDataFromSupabase={fetchDataFromSupabase}
          pendingWorkouts={pendingWorkouts}
          setPendingWorkouts={setPendingWorkouts}
        />
      )}

      {currentScreen === 'config' && (
        <ConfigScreen
          currentUser={currentUser}
          fetchDataFromSupabase={fetchDataFromSupabase}
        />
      )}

       {/* MUVFIT-NOTIF-BTN: BOTÃO REDONDO CAIXA DE CORRESPONDÊNCIA (📬) */}
{activeUserId && (
  <TouchableOpacity
    onPress={async () => {
      await fetchUserNotifications(activeUserId);
      setIsNotificationsModalOpen(true);
      const unreadIds = notifications.filter(n => !n.is_read).map(n => n.id);
      if (unreadIds.length > 0) {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        await supabase
          .from('notifications')
          .update({ is_read: true })
          .in('id', unreadIds)
          .eq('user_id', activeUserId);
      }
    }}
    style={{
      position: 'absolute',
      bottom: 84,
      right: 26,
      width: 50,
      height: 50,
      borderRadius: 25,
      backgroundColor: '#1E3A8A',
      justifyContent: 'center',
      alignItems: 'center',
      elevation: 6,
      zIndex: 15,
      borderWidth: 2,
      borderColor: '#FFFFFF',
    }}
  >
    <Text style={{ fontSize: 22 }}>📬</Text>
    {unreadNotificationsCount > 0 && (
      <View
        style={{
          position: 'absolute',
          top: -4,
          right: -4,
          minWidth: 20,
          height: 20,
          borderRadius: 10,
          backgroundColor: '#EF4444',
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: 5,
          borderWidth: 1.5,
          borderColor: '#FFFFFF',
        }}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>
          {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
        </Text>
      </View>
    )}
  </TouchableOpacity>
)}
        {/* BOTÃO FLUTUANTE DE REGISTRO DE TREINO (mais baixo, sem barra inferior) */}
      <TouchableOpacity 
        style={{
          position: 'absolute', bottom: 20, right: 20, backgroundColor: '#f97316',
          paddingVertical: 14, paddingHorizontal: 20, borderRadius: 30, elevation: 5, shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 3.84, zIndex: 10
        }}
        onPress={() => setIsWorkoutModalOpen(true)}
      >
        <Text style={{ color: '#ffffff', fontWeight: 'bold' }}>🏋️ MUVFIT TREINO</Text>
      </TouchableOpacity>
      <NotificationsModal
  visible={isNotificationsModalOpen}
  onClose={() => setIsNotificationsModalOpen(false)}
  notifications={notifications}
  onDeleteNotification={handleDeleteNotification}
/>

      {/* ABA / SETA LATERAL PARA ABRIR O MENU (fica sempre visível na esquerda) */}
      {!isSidebarOpen && (
        <TouchableOpacity
          onPress={() => setIsSidebarOpen(true)}
          style={{
            position: 'absolute',
            left: 0,
            top: '45%',
            backgroundColor: '#1e3a8a',
            paddingVertical: 18,
            paddingLeft: 6,
            paddingRight: 10,
            borderTopRightRadius: 12,
            borderBottomRightRadius: 12,
            borderWidth: 1,
            borderLeftWidth: 0,
            borderColor: '#3b82f6',
            zIndex: 99990,
            elevation: 10
          }}
        >
          <Text style={{ color: '#ffffff', fontSize: 16, fontWeight: 'bold' }}>❯</Text>
        </TouchableOpacity>
      )}

      {/* MENU LATERAL RETRÁTIL (GAVETA) */}
      {isSidebarOpen && (
        <View style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          flexDirection: 'row',
          zIndex: 99995,
          elevation: 20
        }}>
          {/* Painel azul lateral com os botões */}
          <View style={{
            width: 210,
            backgroundColor: '#1e3a8a',
            paddingTop: 40,
            paddingHorizontal: 14,
            borderRightWidth: 2,
            borderRightColor: '#3b82f6',
            shadowColor: '#000',
            shadowOffset: { width: 4, height: 0 },
            shadowOpacity: 0.3,
            shadowRadius: 6
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#3b82f6' }}>
              <Text style={{ color: '#f97316', fontSize: 16, fontWeight: '900' }}>MENU MUVFIT</Text>
              <TouchableOpacity
                onPress={() => setIsSidebarOpen(false)}
                style={{ backgroundColor: '#3b82f6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}
              >
                <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: 'bold' }}>❮</Text>
              </TouchableOpacity>
            </View>

            {[
              { id: 'dashboard', icon: '👤', label: 'Atleta' },
              { id: 'ligas', icon: '🏆', label: 'Ligas' },
              { id: 'feed', icon: '🔥', label: 'Feed' },
              { id: 'ranking', icon: '🏅', label: 'Classificação' },
              ...(currentUser?.isAdmin ? [{ id: 'admin', icon: '🛡️', label: 'Admin' }] : []),
              { id: 'config', icon: '⚙️', label: 'Config' }
            ].map((item) => {
              const isActive = currentScreen === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                   onPress={() => {
                  if (item.id === 'dashboard') {
                    setSelectedProfileId(null);
                  }
                  setCurrentScreen(item.id);
                  setIsSidebarOpen(false);
                }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingVertical: 14,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    marginBottom: 8,
                    backgroundColor: isActive ? '#f97316' : 'transparent'
                  }}
                >
                  <Text style={{ fontSize: 18, marginRight: 12 }}>{item.icon}</Text>
                  <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: isActive ? 'bold' : '600' }}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Fundo escuro ao lado: clicar fora também fecha o menu */}
          <TouchableOpacity
            style={{ flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.4)' }}
            activeOpacity={1}
            onPress={() => setIsSidebarOpen(false)}
          />
        </View>
      )}


      <WorkoutModal
        isOpen={isWorkoutModalOpen}
        onClose={() => setIsWorkoutModalOpen(false)}
        selectedActivity={selectedActivity}
        setSelectedActivity={setSelectedActivity}
        workoutDate={workoutDate}
        setWorkoutDate={setWorkoutDate}
        workoutCaption={workoutCaption}
        setWorkoutCaption={setWorkoutCaption}
        kmInput={kmInput}
        setKmInput={setKmInput}
        handleTriggerPhoto={handleTriggerPhoto}
        photoEvidence={photoEvidence}
        setPhotoEvidence={setPhotoEvidence}
        onSubmit={handleSaveWorkout}
        submitting={workoutSubmitting}
          challenges={challenges}
        memberships={memberships}
        currentUser={currentUser}
      />
                  {/* ⚖️ MODAL ROBUSTO: EVOLUÇÃO DE PESO ATLETA */}
          {isWeightChartModalOpen && (
            <View style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 999999,
            }}>
              <View style={{
                width: '90%',
                maxWidth: 600,
                backgroundColor: '#FFFFFF',
                borderRadius: 16,
                overflow: 'hidden',
                elevation: 24,
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.25,
                shadowRadius: 10,
              }}>
                {/* Cabeçalho / Título */}
                <View style={{
                  backgroundColor: '#1E3A8A',
                  paddingHorizontal: 20,
                  paddingVertical: 16,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' }}>⚖️ Evolução de Peso</Text>
                  <TouchableOpacity
                    style={{ backgroundColor: '#EF4444', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 }}
                    onPress={() => setIsWeightChartModalOpen(false)}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' }}>Fechar X</Text>
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ padding: 20, maxHeight: 550 }}>
                  {/* TRAVA DE PRIVACIDADE: Só exibe inputs se for o Dono do Perfil (selectedProfileId nulo ou igual ao atual) */}
                  {(!selectedProfileId || selectedProfileId === currentUser?.id) ? (
                    <View style={{ marginBottom: 20 }}>
                      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
                        {/* Bloco Peso Atual */}
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#475569', marginBottom: 4 }}>Peso Atual (kg)</Text>
                          <TextInput
                            style={{ height: 42, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, fontSize: 14, color: '#1E293B', backgroundColor: '#F8FAFC' }}
                            placeholder="0.0"
                            placeholderTextColor="#94a3b8"
                            keyboardType="numeric"
                            value={newWeightValueInput || ''}
                            onChangeText={(val) => setNewWeightValueInput(val.replace(',', '.'))}
                          />
                        </View>

                        {/* Bloco Período Mês/Ano */}
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#475569', marginBottom: 4 }}>Período (Mês/Ano)</Text>
                          {/* Input tipo 'month' nativo web - abre o seletor limpo do navegador sem quebrar */}
                          <input
                            type="month"
                            style={{ height: '42px', width: '100%', borderWidth: '1px', borderStyle: 'solid', borderColor: '#CBD5E1', borderRadius: '8px', paddingLeft: '12px', paddingRight: '12px', fontSize: '14px', color: '#1E293B', backgroundColor: '#F8FAFC', boxSizing: 'border-box' }}
                            value={selectedWeightPeriod || new Date().toISOString().substring(0, 7)}
                            onChange={(e) => setSelectedWeightPeriod(e.target.value)}
                          />
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end', marginBottom: 8 }}>
                  {/* Bloco Meta */}
                  <View style={{ flex: 1, minWidth: 160 }}>
                    <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#475569', marginBottom: 4 }}>Meta de Peso (kg)</Text>
                    <TextInput
                      style={{ height: 42, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, fontSize: 14, backgroundColor: '#FFFFFF' }}
                      placeholder="Definir meta"
                      placeholderTextColor="#94a3b8"
                      keyboardType="numeric"
                      value={weightMetaInput || ''}
                      onChangeText={(val) => setWeightMetaInput(val.replace(',', '.'))}
                    />
                  </View>

                  {/* Botão Registrar */}
                  <TouchableOpacity
                    style={{ backgroundColor: '#10B981', height: 42, paddingHorizontal: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center' }}
                    onPress={() => {
                      if (typeof handleRegisterWeight === 'function') {
                        handleRegisterWeight();
                      }
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 }}>💾 Registrar Peso</Text>
                  </TouchableOpacity>
                </View>

                {/* CONTROLES DE EXCLUSÃO MINIMALISTA */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, marginBottom: 16, paddingHorizontal: 4 }}>
                  <TouchableOpacity
                    onPress={() => setIsWeightDeleteMode(!isWeightDeleteMode)}
                    style={{ width: 18, height: 18, borderWidth: 1.5, borderColor: '#1E3A8A', borderRadius: 4, justifyContent: 'center', alignItems: 'center', backgroundColor: isWeightDeleteMode ? '#1E3A8A' : 'transparent' }}
                  >
                    {isWeightDeleteMode && <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>✓</Text>}
                  </TouchableOpacity>
                  <Text style={{ fontSize: 13, color: '#1E3A8A', marginLeft: 8, fontWeight: '500' }}>Habilitar Excluir Peso</Text>
                </View>
                    </View>
                  ) : (
                    /* Exibição modo leitura para Visitantes */
                    <View style={{ padding: 12, backgroundColor: '#F1F5F9', borderRadius: 8, marginBottom: 20 }}>
                      <Text style={{ fontSize: 12, color: '#64748B', fontWeight: 'bold' }}>👤 Modo de Visualização (Perfil de Visitante)</Text>
                    </View>
                  )}

                  {/* 📊 GRÁFICO DE LINHAS ROLÁVEL (SVG INTEGRADO) */}
                  <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#1E3A8A', marginBottom: 8 }}>Linha de Evolução Histórica</Text>
                            <View style={{ borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, overflow: 'hidden', backgroundColor: '#FFFFFF', padding: 10 }}>
            {(!weightHistoryList || weightHistoryList.length === 0) ? (
              /* 📭 CENÁRIO VAZIO: O gráfico nasce 100% limpo, sem dados automáticos */
              <View style={{ height: 200, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 8 }}>
                <Text style={{ fontSize: 24, marginBottom: 6 }}>⚖️</Text>
                <Text style={{ fontSize: 13, fontWeight: 'bold', color: '#64748B' }}>Nenhum peso registrado ainda</Text>
                <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>Use os campos acima para iniciar seu histórico</Text>
              </View>
            ) : (
              /* 📊 CENÁRIO DINÂMICO: Só renderiza os nós caso o usuário cadastre informações reais */
              <ScrollView horizontal={true} showsHorizontalScrollIndicator={true} style={{ width: '100%' }}>
                <View style={{ width: Math.max(500, weightHistoryList.length * 90), height: 200, paddingRight: 20, justifyContent: 'center', position: 'relative' }}>
                  
                  {/* Linhas de Grade de Fundo */}
                  <View style={{ position: 'absolute', left: 30, right: 0, top: 20, bottom: 30, justifyContent: 'space-between' }}>
                    {[1, 2, 3, 4].map((i) => <View key={i} style={{ height: 1, backgroundColor: '#F1F5F9', width: '100%' }} />)}
                  </View>

                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 120, paddingHorizontal: 10, position: 'relative' }}>
                    {weightHistoryList.slice(-5).map((item, index) => {
                      const minW = Math.min(...weightHistoryList.map(w => w.weight)) - 5;
                      const maxW = Math.max(...weightHistoryList.map(w => w.weight)) + 5;
                      const range = maxW - minW || 1;
                      const pct = ((item.weight - minW) / range) * 80;

                      return (
                        <View key={item.id || index} style={{ alignItems: 'center', width: 60 }}>
                          <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#334155', marginBottom: 2 }}>
                            {parseFloat(item.weight).toFixed(1)}
                          </Text>
                                         {/* 🔵 PONTO INTELIGENTE: VIRA (-) BOTÃO DE EXCLUSÃO SE HABILITADO */}
                               {isWeightDeleteMode ? (
                  <TouchableOpacity
                    onPress={() => handleDeleteWeightItem(item.id)}
                    style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#EF4444', justifyContent: 'center', alignItems: 'center', position: 'absolute', zIndex: 99, bottom: pct - 11 }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: 'bold', marginTop: -3 }}>-</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: '#1E3A8A', borderWidth: 2, borderColor: '#FFFFFF', position: 'absolute', bottom: pct - 5 }} />
                )}
                <Text style={{ color: '#647488', fontSize: 10, position: 'absolute', top: 14 }}>
                  {item.period ? item.period.split('-').reverse().join('/') : ''}
                </Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              </ScrollView>
            )}
          </View>

          {/* 🎯 RODAPÉ COM CÁLCULOS TOTALMENTE AUTOMÁTICOS EM TEMPO REAL */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, backgroundColor: '#F8FAFC', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0' }}>
            <Text style={{ fontSize: 13, color: '#334155', fontWeight: 'bold' }}>
              🎯 Meta: <Text style={{ color: '#1E3A8A' }}>{weightMetaInput ? `${weightMetaInput} kg` : 'Não definida'}</Text>
            </Text>
            <Text style={{ fontSize: 13, color: '#334155', fontWeight: 'bold' }}>
              📈 Progresso Total: {' '}
              <Text style={{ 
                color: (!weightHistoryList || weightHistoryList.length < 2) ? '#64748B' : 
                       (weightHistoryList[weightHistoryList.length - 1].weight <= weightHistoryList[0].weight ? '#10B981' : '#EF4444')
              }}>
                {(() => {
                  if (!weightHistoryList || weightHistoryList.length < 2) return '0.0 kg';
                  const diff = weightHistoryList[weightHistoryList.length - 1].weight - weightHistoryList[0].weight;
                  return `${diff > 0 ? '+' : ''}${diff.toFixed(1)} kg`;
                })()}
              </Text>
            </Text>
          </View>
                </ScrollView>
              </View>
            </View>
          )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff', overflow: 'visible', zIndex: 9999 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1e3a8a' },
  loadingText: { color: '#ffffff', marginTop: 12, fontWeight: 'bold' },
  authContainer: { flex: 1, backgroundColor: '#1e3a8a' },
  authScroll: { padding: 24, justifyContent: 'center', flexGrow: 1 },
  brandTitleCenter: { fontSize: 36, fontWeight: '900', color: '#f97316', textAlign: 'center' },
  brandSubtitleCenter: { fontSize: 12, fontWeight: 'bold', color: '#ffffff', textAlign: 'center', marginBottom: 24 },
  authCard: { backgroundColor: '#ffffff', borderRadius: 12, padding: 16, elevation: 5 },
  authCardTitle: { fontSize: 16, fontWeight: 'bold', color: '#1e3a8a', textAlign: 'center', marginBottom: 16 },
  input: { backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 6, padding: 10, fontSize: 14, marginBottom: 12, color: '#0f172a' },
  genderRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  genderChip: { flex: 1, paddingVertical: 10, borderRadius: 6, alignItems: 'center', backgroundColor: '#f1f5f9' },
  genderChipActive: { backgroundColor: '#f97316' },
  genderText: { color: '#475569', fontWeight: 'bold', fontSize: 13 },
  genderTextActive: { color: '#ffffff' },
  primaryBtn: { backgroundColor: '#f97316', paddingVertical: 12, borderRadius: 6, alignItems: 'center', marginTop: 6 },
  primaryBtnText: { color: '#ffffff', fontSize: 14, fontWeight: 'bold' },
  toggleAuthBtn: { marginTop: 14, alignItems: 'center' },
  toggleAuthText: { fontSize: 12, fontWeight: 'bold', color: '#1e3a8a' },
  topHeader: { padding: 16, backgroundColor: '#1e3a8a', overflow: 'visible', zIndex: 9999 },
  brandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  brandTitle: { fontSize: 22, fontWeight: '900', color: '#f97316' },
  brandSubtitle: { fontSize: 11, fontWeight: 'bold', color: '#ffffff' },
  logoutBtn: { backgroundColor: '#dc2626', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  logoutBtnText: { color: '#ffffff', fontSize: 11, fontWeight: 'bold' }
});
