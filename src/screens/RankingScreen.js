// src/screens/RankingScreen.js
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity } from 'react-native';
import { supabase } from '../../supabaseClient';
import CustomPicker from '../components/CustomPicker';

function getEffectiveInscriptionStatus(liga) {
  const manual = String(liga?.status_inscription || '').trim().toLowerCase();
  if (manual === 'aberto') return 'Aberto';
  if (manual === 'fechado') return 'Fechado';

  const duration = String(liga?.rules?.base?.leagueDuration || 'MENSAL').toUpperCase();
  const now = new Date();

  if (duration.includes('SEMAN')) {
    const dow = now.getDay(); // 0 = Domingo, 1 = Segunda, 2 = Terça
    return dow <= 2 ? 'Aberto' : 'Fechado';
  }
  if (duration.includes('ANU')) {
    return now.getMonth() === 0 ? 'Aberto' : 'Fechado'; // Janeiro
  }
  // Mensal (padrão): dias 1 a 5
  return now.getDate() <= 5 ? 'Aberto' : 'Fechado';
}
export default function RankingScreen({
  memberships,
  currentUser,
  onNavigateToProfile,
  activeChallengeId,
  setActiveChallengeId,
  challenges
}) {
  const [profiles, setProfiles] = React.useState([]);
  const [userMembership, setUserMembership] = React.useState(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [leagueStatus, setLeagueStatus] = React.useState('Aberto');
  const [leagueMembers, setLeagueMembers] = React.useState([]);
  const [hallOfFame, setHallOfFame] = React.useState([]); // Pronto para receber histórico de campeões
  const [selectedTiebreakerAthlete, setSelectedTiebreakerAthlete] = React.useState(null);
 
  const currentLeagueId = activeChallengeId || challenges?.[0]?.id || null;
const [leagueWorkouts, setLeagueWorkouts] = React.useState([]);
  const [selectedSeasonKey, setSelectedSeasonKey] = React.useState('current');
  const currentLeagueObj = (challenges || []).find(c => String(c.id) === String(currentLeagueId));
  const rawPeriod =
    currentLeagueObj?.rules?.base?.leagueDuration ||
    currentLeagueObj?.rules?.base?.periodo ||
    currentLeagueObj?.rules?.base?.period ||
    currentLeagueObj?.rules?.base?.duration ||
    currentLeagueObj?.rules?.base?.duracao ||
    currentLeagueObj?.rules?.periodo ||
    currentLeagueObj?.period ||
    currentLeagueObj?.duration ||
    'mensal';
  const currentLeaguePeriod = String(rawPeriod).toLowerCase();
  const [isRulesModalOpen, setIsRulesModalOpen] = React.useState(false);
  
const rulesObj = currentLeagueObj?.rules || {};
const baseRules = rulesObj?.base || {};
const muralText = String(
  baseRules.muralText ?? baseRules.mural_text ?? baseRules.mural ?? currentLeagueObj?.muralText ?? ''
).trim();

const durationLabel = React.useMemo(() => {
  const raw = String(baseRules.leagueDuration || currentLeaguePeriod || 'MENSAL').toUpperCase();
  if (raw.includes('SEMAN')) return 'Semanal';
  if (raw.includes('ANU')) return 'Anual';
  return 'Mensal';
}, [baseRules.leagueDuration, currentLeaguePeriod]);
const [selectedRuleModality, setSelectedRuleModality] = React.useState('');

  const enabledModalities = React.useMemo(() => {
    const enabledMap =
      rulesObj?.enabledActivities ||
      baseRules?.enabledActivities ||
      rulesObj?.base?.enabledActivities ||
      {};

    const mods =
      rulesObj?.modalidades && typeof rulesObj.modalidades === 'object'
        ? rulesObj.modalidades
        : {};

    const normalizeKey = (str) =>
      String(str || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/\s+/g, '')
        .trim()
        .toLowerCase();

    const formatSteps = (steps, unit) => {
      if (!Array.isArray(steps) || steps.length === 0) return [];
      return steps
        .filter((s) => s && (s.pts || s.t1 || s.k1 || s.t2 || s.k2))
        .map((s) => {
          const a = s.t1 ?? s.k1 ?? '';
          const b = s.t2 ?? s.k2 ?? '';
          const pts = s.pts ?? '?';
          if (s.type === 'Entre' || (a && b)) {
            return `Entre ${a} e ${b} ${unit} = ${pts} pts`;
          }
          if (a) return `A partir de ${a} ${unit} = ${pts} pts`;
          return `Faixa ${unit} = ${pts} pts`;
        });
    };

    const buildRuleSummary = (label, cfg) => {
      const k = normalizeKey(label);
      const lines = [];
      const pointsParts = [];

      if (k === 'musculacao') {
        if (cfg.muscTempoMinEnabled) {
          pointsParts.push(`Mín. ${cfg.muscTempoMinMinutes || '?'} min = ${cfg.muscTempoMinPoints || '?'} pts`);
          lines.push(`Tempo mínimo: ${cfg.muscTempoMinMinutes || '?'} min para ganhar ${cfg.muscTempoMinPoints || '?'} pts.`);
        }
        if (cfg.muscStepEnabled) {
          const sLines = formatSteps(cfg.muscStepsList, 'min');
          if (sLines.length) {
            pointsParts.push('Faixas por tempo');
            lines.push(...sLines);
          }
        }
      } else if (k === 'crossfit') {
        if (cfg.crossTempoMinEnabled) {
          pointsParts.push(`Mín. ${cfg.crossTempoMinMinutes || '?'} min = ${cfg.crossTempoMinPoints || '?'} pts`);
          lines.push(`Tempo mínimo: ${cfg.crossTempoMinMinutes || '?'} min para ganhar ${cfg.crossTempoMinPoints || '?'} pts.`);
        }
        if (cfg.crossStepEnabled) {
          const sLines = formatSteps(cfg.crossStepsList, 'min');
          if (sLines.length) {
            pointsParts.push('Faixas por tempo');
            lines.push(...sLines);
          }
        }
      } else if (k === 'aerobico') {
        if (cfg.aeroTempoMinEnabled) {
          pointsParts.push(`Mín. ${cfg.aeroTempoMinMinutes || '?'} min = ${cfg.aeroTempoMinPoints || '?'} pts`);
          lines.push(`Tempo mínimo: ${cfg.aeroTempoMinMinutes || '?'} min para ganhar ${cfg.aeroTempoMinPoints || '?'} pts.`);
        }
        if (cfg.aeroStepEnabled) {
          const sLines = formatSteps(cfg.aeroStepsList, 'min');
          if (sLines.length) {
            pointsParts.push('Faixas por tempo');
            lines.push(...sLines);
          }
        }
      } else if (k === 'corrida' || k === 'caminhada' || k === 'bike') {
        const prefix = k === 'corrida' ? 'corr' : k === 'caminhada' ? 'cami' : 'bike';
        if (cfg[`${prefix}KmMinEnabled`]) {
          pointsParts.push(`Mín. ${cfg[`${prefix}KmMinDistance`] || '?'} km = ${cfg[`${prefix}KmMinPoints`] || '?'} pts`);
          lines.push(`Distância mínima: ${cfg[`${prefix}KmMinDistance`] || '?'} km para ${cfg[`${prefix}KmMinPoints`] || '?'} pts.`);
        }
        if (cfg[`${prefix}StepKmEnabled`]) {
          const sLines = formatSteps(cfg[`${prefix}KmStepsList`], 'km');
          if (sLines.length) {
            pointsParts.push('Faixas por KM');
            lines.push(...sLines);
          }
        }
        if (cfg[`${prefix}TempoMinEnabled`]) {
          pointsParts.push(`Mín. ${cfg[`${prefix}TempoMinMinutes`] || '?'} min = ${cfg[`${prefix}TempoMinPoints`] || '?'} pts`);
          lines.push(`Tempo mínimo: ${cfg[`${prefix}TempoMinMinutes`] || '?'} min para ${cfg[`${prefix}TempoMinPoints`] || '?'} pts.`);
        }
        if (cfg[`${prefix}StepTempoEnabled`]) {
          const sLines = formatSteps(cfg[`${prefix}TimeStepsList`], 'min');
          if (sLines.length) {
            pointsParts.push('Faixas por tempo');
            lines.push(...sLines);
          }
        }
      } else if (k === 'lutas') {
        if (cfg.lutasTempoMinEnabled) {
          pointsParts.push(`Mín. ${cfg.lutasTempoMinMinutes || '?'} min = ${cfg.lutasTempoMinPoints || '?'} pts`);
          lines.push(`Tempo mínimo: ${cfg.lutasTempoMinMinutes || '?'} min para ${cfg.lutasTempoMinPoints || '?'} pts.`);
        }
      } else if (k === 'esportescoletivos') {
        if (cfg.coletivosTempoMinEnabled) {
          pointsParts.push(`Mín. ${cfg.coletivosTempoMinMinutes || '?'} min = ${cfg.coletivosTempoMinPoints || '?'} pts`);
          lines.push(`Tempo mínimo: ${cfg.coletivosTempoMinMinutes || '?'} min para ${cfg.coletivosTempoMinPoints || '?'} pts.`);
        }
      } else if (k === 'passosdiarios') {
        if (cfg.passosMultEnabled) {
          const mult = cfg.passosMultValue || '0.1';
          pointsParts.push(`Multiplicador ${mult} pts/passo`);
          lines.push(`Cada passo vale ${mult} pts (ex.: 10.000 passos = ${10000 * Number(mult || 0)} pts).`);
        }
      }

      return {
        pointsText: pointsParts.length ? pointsParts.join(' • ') : 'Sem regra de pontos ativa no Admin',
        criteriaText: lines.length ? lines.join(' | ') : 'Critério não configurado no Admin para esta modalidade.'
      };
    };

    const enabledKeys = Object.entries(enabledMap)
      .filter(([, isEnabled]) => Boolean(isEnabled))
      .map(([name]) => name);

    const modEntries = Object.entries(mods);

    return enabledKeys.map((name) => {
      const targetNorm = normalizeKey(name);
      const found = modEntries.find(([modKey]) => normalizeKey(modKey) === targetNorm);
      const cfg = found && typeof found[1] === 'object' ? found[1] : {};
      const summary = buildRuleSummary(name, cfg);

      return {
        key: name,
        label: name,
        pointsText: summary.pointsText,
        criteriaText: summary.criteriaText
      };
    });
  }, [rulesObj, baseRules]);

  React.useEffect(() => {
    if (!isRulesModalOpen) return;
    if (enabledModalities.length === 0) {
      setSelectedRuleModality('');
      return;
    }
    const stillExists = enabledModalities.some((m) => m.key === selectedRuleModality);
    if (!stillExists) {
      setSelectedRuleModality(enabledModalities[0].key);
    }
  }, [isRulesModalOpen, enabledModalities, selectedRuleModality]);

  const activeModalityRule = React.useMemo(
    () => enabledModalities.find((m) => m.key === selectedRuleModality) || enabledModalities[0] || null,
    [enabledModalities, selectedRuleModality]
  );

const modalityEntries = React.useMemo(() => {
  const source =
    rulesObj?.modalities && typeof rulesObj.modalities === 'object'
      ? rulesObj.modalities
      : rulesObj?.activities && typeof rulesObj.activities === 'object'
        ? rulesObj.activities
        : Object.fromEntries(
            Object.entries(rulesObj || {}).filter(([k]) => k !== 'base' && k !== 'desempates')
          );

  return Object.entries(source || {}).filter(([, cfg]) => cfg && typeof cfg === 'object');
}, [rulesObj]);
  // Gera APENAS a temporada atual + anteriores já encerradas (NUNCA futuras)
  const buildSeasonOptions = React.useCallback((period, workoutsList, createdAtStr) => {
    const now = new Date();

    const makeRange = (refDate) => {
      const ry = refDate.getFullYear();
      const rm = refDate.getMonth();
      const rd = refDate.getDate();

      if (period.includes('seman')) {
        const dow = refDate.getDay(); // 0 = Domingo, 6 = Sábado
        const start = new Date(ry, rm, rd - dow, 0, 0, 0, 0);
        const end = new Date(ry, rm, rd + (6 - dow), 23, 59, 59, 999);
        const monthShort = start
          .toLocaleString('pt-BR', { month: 'short' })
          .replace('.', '');
        const monthCap = monthShort.charAt(0).toUpperCase() + monthShort.slice(1);
        const weekOfMonth = Math.ceil(start.getDate() / 7);
        const key = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
        const label = `${monthCap}/${start.getFullYear()} - Semana ${weekOfMonth}`;
        return { key, start, end, label };
      }

      if (period.includes('anu')) {
        const start = new Date(ry, 0, 1, 0, 0, 0, 0);
        const end = new Date(ry, 11, 31, 23, 59, 59, 999);
        return { key: `${ry}`, start, end, label: `${ry}` };
      }

      // mensal (padrão)
      const start = new Date(ry, rm, 1, 0, 0, 0, 0);
      const end = new Date(ry, rm + 1, 0, 23, 59, 59, 999);
      const monthName = start.toLocaleString('pt-BR', { month: 'long' });
      const key = `${ry}-${String(rm + 1).padStart(2, '0')}`;
      return { key, start, end, label: `${monthName.charAt(0).toUpperCase() + monthName.slice(1)}/${ry}` };
    };

    const current = makeRange(now);
    const options = [{ ...current, key: 'current', label: `${current.label} (Atual)` }];

    // Data mais antiga: criação da liga ou treino mais antigo
    let oldest = createdAtStr ? new Date(createdAtStr) : new Date(now);
    (workoutsList || []).forEach((w) => {
      if (w?.date) {
        const wd = new Date(String(w.date).includes('T') ? w.date : `${w.date}T12:00:00`);
        if (!isNaN(wd) && wd < oldest) oldest = wd;
      }
    });

    // Anda apenas para trás até a data mais antiga (nunca para frente)
    let cursor = new Date(current.start);
    let safety = 0;
    while (safety < 24) {
      if (period.includes('seman')) cursor.setDate(cursor.getDate() - 7);
      else if (period.includes('anu')) cursor.setFullYear(cursor.getFullYear() - 1);
      else cursor.setMonth(cursor.getMonth() - 1);

      const range = makeRange(cursor);
      if (range.end < oldest) break;
      options.push({ ...range, label: `${range.label} (Encerrada)` });
      safety++;
    }

    return options;
  }, []);

  const seasonOptions = React.useMemo(
    () => buildSeasonOptions(currentLeaguePeriod, leagueWorkouts, currentLeagueObj?.created_at),
    [buildSeasonOptions, currentLeaguePeriod, leagueWorkouts, currentLeagueObj?.created_at]
  );

  const activeSeasonRange =
    seasonOptions.find(o => o.key === selectedSeasonKey) || seasonOptions[0];
  
// Calcula automaticamente o Hall da Fama a partir das temporadas encerradas
  React.useEffect(() => {
    const closedSeasons = (seasonOptions || []).filter(o => o.key !== 'current');
    if (closedSeasons.length === 0 || !leagueWorkouts || leagueWorkouts.length === 0) {
      setHallOfFame([]);
      return;
    }

    const winsMap = {};

    closedSeasons.forEach((season) => {
      const pointsByUser = {};

      leagueWorkouts.forEach((w) => {
        if (!w?.user_id || !w?.date) return;
        const wd = new Date(String(w.date).includes('T') ? w.date : `${w.date}T12:00:00`);
        if (isNaN(wd) || wd < season.start || wd > season.end) return;

        const pts = Number(w.points || w.pts || w.score || 0);
        if (pts <= 0) return;
        pointsByUser[w.user_id] = (pointsByUser[w.user_id] || 0) + pts;
      });

      const entries = Object.entries(pointsByUser).sort((a, b) => b[1] - a[1]);
      if (entries.length > 0 && entries[0][1] > 0) {
        const winnerId = entries[0][0];
        winsMap[winnerId] = (winsMap[winnerId] || 0) + 1;
      }
    });

    const rankedWinners = Object.entries(winsMap)
      .map(([userId, wins]) => {
        const prof = (profiles || []).find(p => String(p.id) === String(userId));
        return {
          user_id: userId,
          name: prof?.nickname || prof?.full_name || 'Atleta',
          avatar: prof?.avatar_url || null,
          wins
        };
      })
      .sort((a, b) => b.wins - a.wins)
      .slice(0, 3);

    setHallOfFame(rankedWinners);
  }, [seasonOptions, leagueWorkouts, profiles]);
  React.useEffect(() => {
    setSelectedSeasonKey('current');
  }, [currentLeagueId]);
  
  React.useEffect(() => {
    if (currentUser?.id && currentLeagueId) {
      loadUserStatus();
    }
  }, [currentUser?.id, currentLeagueId, challenges]);

  async function loadUserStatus() {
    if (!currentUser?.id || !currentLeagueId) return;
    try {
      // 1. Busca a inscrição do usuário especificamente na liga selecionada
      const { data: memData } = await supabase
        .from('league_memberships')
        .select('*')
        .eq('user_id', currentUser.id)
        .eq('league_id', currentLeagueId)
        .maybeSingle();
      // Busca todos os perfis para exibir foto e nome
      const { data: allProfiles } = await supabase
        .from('profiles')
        .select('id, nickname, full_name, avatar_url');
      if (allProfiles) setProfiles(allProfiles);

      // Busca todos os membros vinculados a esta liga
      const { data: allMembers } = await supabase
        .from('league_memberships')
        .select('*')
        .eq('league_id', currentLeagueId);
      if (allMembers) setLeagueMembers(allMembers);
// Busca treinos aprovados para somar pontos/desempate por temporada
const { data: allWorkouts } = await supabase
        .from('pending_workouts')
        .select('id, user_id, challenge_id, activity, date, points_computed, km_distance, duration_minutes, status')
        .eq('status', 'approved');
      if (Array.isArray(allWorkouts)) {
        const filteredLeagueWorkouts = allWorkouts.filter((w) => {
          const sameLeague = String(w.challenge_id || w.league_id || '') === String(currentLeagueId);
          const isApproved = String(w.status || '').toLowerCase() === 'approved';
          return sameLeague && isApproved;
        });
        setLeagueWorkouts(filteredLeagueWorkouts);
      }
      setUserMembership(memData || null);

     // 2. Busca o status atual de inscrições e regras da liga (Aberto/Fechado)
      const { data: ligData } = await supabase
        .from('challenges_v2')
        .select('status_inscription, rules')
        .eq('id', currentLeagueId)
        .maybeSingle();

      setLeagueStatus(getEffectiveInscriptionStatus(ligData));
} catch (err) {
      console.log('Erro ao carregar status do usuário no ranking:', err);
    }
  }
      
  // Solicitar entrada como Atleta Ativo no Desafio da Liga
  async function handleJoinChallenge() {
    if (isSubmitting || !currentUser?.id || !currentLeagueId) return;
    setIsSubmitting(true);
    try {
      // 1. Cria ou reativa a solicitação pendente para o Admin aprovar
      const { error: chalError } = await supabase
        .from('challenge_applications')
        .upsert(
          [{
            user_id: currentUser.id,
            league_id: currentLeagueId,
            status: 'Pendente'
          }],
          { onConflict: 'league_id,user_id' }
        );

      if (chalError) throw chalError;

      // 2. Atualiza ou cria o vínculo na liga como ATLETA PENDENTE
      if (userMembership?.id) {
        const { error: memError } = await supabase
          .from('league_memberships')
          .update({ status: 'ATLETA PENDENTE' })
          .eq('id', userMembership.id);
        if (memError) throw memError;
      } else {
        const { error: memInsertError } = await supabase
          .from('league_memberships')
          .insert([{
            user_id: currentUser.id,
            league_id: currentLeagueId,
            status: 'ATLETA PENDENTE'
          }]);
        if (memInsertError) throw memInsertError;
      }

      alert('Solicitação enviada! Aguarde a aprovação do administrador.');
      await loadUserStatus();
    } catch (err) {
      alert('Erro ao solicitar entrada no desafio: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // Sair do Desafio e voltar a ser apenas Telespectador na Liga
  async function handleBecomeSpectator() {
    if (isSubmitting || !currentUser?.id || !currentLeagueId) return;
    const confirmar = typeof window !== 'undefined'
      ? window.confirm('Deseja sair do desafio e voltar a ser apenas Telespectador nesta liga?')
      : true;
    if (!confirmar) return;

    setIsSubmitting(true);
    try {
      if (userMembership?.id) {
        const { error: memError } = await supabase
          .from('league_memberships')
          .update({ status: 'TELESPECTADOR' })
          .eq('id', userMembership.id);
        if (memError) throw memError;
      }

      // Remove qualquer inscrição pendente/aceita antiga na tabela challenge_applications desta liga
      await supabase
        .from('challenge_applications')
        .delete()
        .eq('user_id', currentUser.id)
        .eq('league_id', currentLeagueId);

      alert('Você agora é um Telespectador nesta liga.');
      await loadUserStatus();
    } catch (err) {
      alert('Erro ao voltar para Telespectador: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

// Solicitar entrada na liga (não membro -> MEMBRO PENDENTE)
  async function handleRequestMembership() {
    if (!currentUser?.id || !currentLeagueId) return;
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('league_memberships')
        .upsert(
          {
            league_id: currentLeagueId,
            user_id: currentUser.id,
            status: 'MEMBRO PENDENTE'
          },
          { onConflict: 'league_id,user_id' }
        );
      if (error) throw error;
      await loadUserStatus();
    } catch (err) {
      console.error('Erro ao solicitar entrada na liga:', err);
    } finally {
      setIsSubmitting(false);
    }
  }

  // Cancelar solicitação de entrada na liga (MEMBRO PENDENTE -> remove)
  async function handleCancelMembership() {
    if (!currentUser?.id || !currentLeagueId) return;
    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('league_memberships')
        .delete()
        .eq('league_id', currentLeagueId)
        .eq('user_id', currentUser.id)
        .eq('status', 'MEMBRO PENDENTE');
      if (error) throw error;
      await loadUserStatus();
    } catch (err) {
      console.error('Erro ao cancelar solicitação:', err);
    } finally {
      setIsSubmitting(false);
    }
  }
  
  React.useEffect(() => {
    async function loadProfiles() {
      try {
        const { data } = await supabase.from('profiles').select('*');
        if (data) setProfiles(data);
      } catch (err) {
        console.log('Erro ao carregar perfis no ranking:', err);
      }
    }
    loadProfiles();
  }, []);

  const isLeagueClosed = String(leagueStatus || '').toUpperCase() === 'FECHADO';

  // Ordena os atletas por pontos no ranking (do maior para o menor)
  const sortedRanking = [...(memberships || [])].sort((a, b) => {
    const ptsA = a.ranking_points || 0;
    const ptsB = b.ranking_points || 0;
    return ptsB - ptsA;
  });

  const podiumEmojis = ['🥇', '🥈', '🥉'];

  // Separa os membros da liga atual entre Atletas Ativos e Telespectadores
   const activeAthletes = (leagueMembers || [])
    .filter(m => m.status === 'ATLETA ATIVO')
    .map(m => {
      const prof = (profiles || []).find(p => String(p.id) === String(m.user_id));

      // Filtra apenas os treinos aprovados do atleta dentro da temporada selecionada
      const seasonWorkouts = (leagueWorkouts || []).filter((w) => {
        if (String(w.user_id || w.athlete_id || '') !== String(m.user_id)) return false;
        if (!w.date || !activeSeasonRange) return false;
        const wDate = new Date(String(w.date).includes('T') ? w.date : `${w.date}T12:00:00`);
        return wDate >= activeSeasonRange.start && wDate <= activeSeasonRange.end;
      });

      const baseRules = currentLeagueObj?.rules?.base || {};
      const capEnabled = !!baseRules.dailyPointsEnabled && Number(baseRules.dailyPointsMax) > 0;
      const dailyCap = Number(baseRules.dailyPointsMax) || 0;

      let seasonPts = 0;
      let seasonSteps = 0;
      let seasonKm = 0;
      let seasonMinutes = 0;
      const ptsByDay = {};

      seasonWorkouts.forEach((w) => {
        const pts = Number(w.points_computed) || 0;
        seasonPts += pts;

        const dayKey = String(w.date || '').slice(0, 10);
        if (dayKey) {
          ptsByDay[dayKey] = (ptsByDay[dayKey] || 0) + pts;
        }

        const act = String(w.activity || '');
        if (act.includes('Passos Diários')) {
          seasonSteps += Number(w.km_distance) || 0;
        } else {
          seasonKm += Number(w.km_distance) || 0;
        }
        seasonMinutes += Number(w.duration_minutes || w.total_minutes || 0) || 0;
      });

      const computedOverflowBank = capEnabled
        ? Object.values(ptsByDay).reduce(
            (sum, dayPts) => sum + Math.max(0, dayPts - dailyCap),
            0
          )
        : 0;

      const persistedBank = Number(
        m.bank_points ?? m.bank_balance ?? m.bank ?? m.points_bank ?? 0
      ) || 0;
const bancoPontosFinal = Math.max(persistedBank, computedOverflowBank);
          const pointsFinal = capEnabled
        ? Math.max(0, seasonPts - computedOverflowBank)
        : seasonPts;

      return {
        ...m,
        name: prof?.nickname || prof?.full_name || 'Atleta MuvFit',
        avatar: prof?.avatar_url || 'https://via.placeholder.com/100',
        points: pointsFinal,
        tiebreakers: {
          bancoPontos: bancoPontosFinal,
          passos: seasonSteps,
          km: Math.round(seasonKm * 100) / 100,
          tempo: seasonMinutes
        }
      };
    })
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;

      const desempates = currentLeagueObj?.rules?.base?.desempates || {};
      const parseOrdem = (ord) => {
        const n = parseInt(String(ord || '99').replace(/\D/g, ''), 10);
        return Number.isNaN(n) ? 99 : n;
      };

      const criteria = [
        {
          id: 'banco',
          enabled: desempates.banco?.enabled !== false,
          order: parseOrdem(desempates.banco?.ordem || '1º'),
          diff: (b.tiebreakers?.bancoPontos || 0) - (a.tiebreakers?.bancoPontos || 0)
        },
        {
          id: 'passos',
          enabled: desempates.passos?.enabled !== false,
          order: parseOrdem(desempates.passos?.ordem || '2º'),
          diff: (b.tiebreakers?.passos || 0) - (a.tiebreakers?.passos || 0)
        },
        {
          id: 'km',
          enabled: desempates.km?.enabled !== false,
          order: parseOrdem(desempates.km?.ordem || '3º'),
          diff: (b.tiebreakers?.km || 0) - (a.tiebreakers?.km || 0)
        },
        {
          id: 'tempo',
          enabled: desempates.tempo?.enabled !== false,
          order: parseOrdem(desempates.tempo?.ordem || '4º'),
          diff: (b.tiebreakers?.tempo || 0) - (a.tiebreakers?.tempo || 0)
        }
      ]
        .filter(c => c.enabled)
        .sort((x, y) => x.order - y.order);

      for (const crit of criteria) {
        if (crit.diff !== 0) return crit.diff;
      }
      return 0;
    });

  const spectators = (leagueMembers || [])
    .filter(m => m.status !== 'ATLETA ATIVO' && m.status !== 'MEMBRO PENDENTE')
    .map(m => {
      const prof = (profiles || []).find(p => String(p.id) === String(m.user_id));
      return {
        ...m,
        name: prof?.nickname || prof?.full_name || 'Membro MuvFit',
        avatar: prof?.avatar_url || 'https://via.placeholder.com/100'
      };
    });
  
  const currentLeagueName = currentLeagueObj?.title || currentLeagueObj?.name || 'Classificação da Liga';
  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* CABEÇALHO COMPACTO COM BOTÃO DE STATUS NA PARTE SUPERIOR */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.pageTitle}>🏆 {currentLeagueName}</Text>
          <Text style={styles.pageSubtitle}>A pontuação é atualizada assim que os treinos são validados.</Text>
        </View>

        {/* BOTÃO MENOR, INTELIGENTE E ALINHADO NO TOPO */}
        <View style={styles.actionHeaderContainer}>
          {!userMembership ? (
              <TouchableOpacity
                style={[styles.smartBtn, styles.btnRequestMember]}
                onPress={handleRequestMembership}
                disabled={isSubmitting}
              >
                <Text style={styles.smartBtnText}>
                  {isSubmitting ? 'Enviando...' : 'Tornar-se Membro'}
                </Text>
              </TouchableOpacity>
            ) : userMembership.status === 'MEMBRO PENDENTE' ? (
              <TouchableOpacity
                style={[styles.smartBtn, styles.btnCancelMember]}
                onPress={handleCancelMembership}
                disabled={isSubmitting}
              >
                <Text style={styles.smartBtnText}>
                  {isSubmitting ? 'Cancelando...' : 'Cancelar Solicitação'}
                </Text>
              </TouchableOpacity>
            ) : userMembership.status === 'TELESPECTADOR' ? (
              isLeagueClosed ? (
                <View style={[styles.smartBtn, styles.btnGray]}>
                  <Text style={styles.smartBtnText}>Inscrições Encerradas</Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={[styles.smartBtn, styles.btnJoinChallenge]}
                  onPress={handleJoinChallenge}
                  disabled={isSubmitting}
                >
                  <Text style={styles.smartBtnText}>
                    {isSubmitting ? 'Enviando...' : '⚡ Tornar-se Atleta Ativo'}
                  </Text>
                </TouchableOpacity>
              )
            ) : userMembership.status === 'ATLETA PENDENTE' ? (
              <View style={[styles.smartBtn, styles.btnGray]}>
                <Text style={styles.smartBtnText}>Pendente de Aprovação</Text>
              </View>
            ) : userMembership.status === 'ATLETA ATIVO' ? (
              <TouchableOpacity
                style={[styles.smartBtn, styles.btnSpectator]}
                onPress={handleBecomeSpectator}
                disabled={isSubmitting}
              >
                <Text style={styles.smartBtnText}>
                  {isSubmitting ? 'Aguarde...' : 'Tornar-se Telespectador'}
                </Text>
              </TouchableOpacity>
            ) : null}
              <TouchableOpacity
            style={styles.rulesBtn}
            onPress={() => setIsRulesModalOpen(true)}
          >
            <Text style={styles.rulesBtnText}>📜 Regras</Text>
          </TouchableOpacity>
        </View>
      </View>

{/* Seletor de Liga próprio do Ranking */}
      {Array.isArray(challenges) && challenges.length > 0 && (
        <View style={styles.leaguePickerBox}>
          <CustomPicker
            label="🎯 Selecione a Liga:"
            selectedValue={currentLeagueId}
            onValueChange={(val) => {
              if (setActiveChallengeId) setActiveChallengeId(val);
            }}
            options={challenges.map(c => ({
              label: String(c?.title || c?.name || 'Desafio'),
              value: String(c?.id || '')
            }))}
          />
        </View>
      )}

      {/* 1. 👑 HALL DA FAMA */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>👑 Hall da Fama</Text>
        <Text style={styles.sectionSubtitle}>Maiores vencedores da história desta liga</Text>

        {hallOfFame.length === 0 ? (
          <View style={styles.podiumRow}>
            {[
              { medal: '🥇', label: 'Ouro', color: '#FEF08A' },
              { medal: '🥈', label: 'Prata', color: '#E2E8F0' },
              { medal: '🥉', label: 'Bronze', color: '#FED7AA' }
            ].map((item) => (
              <View key={item.label} style={[styles.hallCard, { backgroundColor: item.color }]}>
                <Text style={styles.hallMedal}>{item.medal}</Text>
                <Text style={styles.hallName}>A definir</Text>
                <Text style={styles.hallWins}>0 vitórias</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.podiumRow}>
            {hallOfFame.slice(0, 3).map((winner, idx) => (
              <TouchableOpacity
                key={winner.user_id}
                style={[
                  styles.hallCard,
                  { backgroundColor: idx === 0 ? '#FEF08A' : idx === 1 ? '#E2E8F0' : '#FED7AA' }
                ]}
                onPress={() => onNavigateToProfile && onNavigateToProfile(winner.user_id)}
              >
                <Text style={styles.hallMedal}>{idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'}</Text>
                <Image source={{ uri: winner.avatar }} style={styles.hallAvatar} />
                <Text style={styles.hallName} numberOfLines={1}>{winner.name}</Text>
                <Text style={styles.hallWins}>{winner.wins}x campeão</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* 2. 🏆 CLASSIFICAÇÃO (ATLETAS ATIVOS) */}
      <View style={styles.sectionCard}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 8 }}>
          <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>
            🏆 Classificação ({activeAthletes.length})
          </Text>

          {Array.isArray(seasonOptions) && seasonOptions.length > 0 && (
            <View style={{ borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, backgroundColor: '#F8FAFC', overflow: 'hidden', height: 32, justifyContent: 'center' }}>
              <select
                value={selectedSeasonKey}
                onChange={(e) => setSelectedSeasonKey(e.target.value)}
                style={{
                  height: '100%',
                  padding: '0 8px',
                  border: 'none',
                  outline: 'none',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  color: '#1E3A8A',
                  backgroundColor: 'transparent',
                  cursor: 'pointer'
                }}
              >
                {seasonOptions.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </View>
          )}
        </View>
        {activeAthletes.length === 0 ? (
          <Text style={styles.emptyText}>Nenhum atleta ativo inscrito nesta liga ainda.</Text>
        ) : (
          activeAthletes.map((athlete, index) => {
            const isTop3 = index < 3;
            const positionLabel = `${index + 1}º`;
            const isMe = String(athlete.user_id) === String(currentUser?.id);

            return (
              <View
                key={athlete.id || athlete.user_id}
                style={[
                  styles.rankCard,
                  isTop3 && styles.rankTop3Card,
                  index === 0 && styles.rankFirst,
                  isMe && styles.rankCardMe
                ]}
              >
                {/* Posição Ordinal */}
                <View style={styles.positionBox}>
                  <Text style={[styles.positionText, isTop3 && styles.positionTextTop3]}>
                    {positionLabel}
                  </Text>
                </View>

                {/* Foto (depois da posição e antes do nome) + Nome clicável */}
                <TouchableOpacity
                  style={styles.clickableAthlete}
                  onPress={() => onNavigateToProfile && onNavigateToProfile(athlete.user_id)}
                >
                  <Image
                    source={{ uri: athlete.avatar }}
                    style={[styles.userAvatar, isTop3 && styles.userAvatarTop3]}
                  />
                  <View style={styles.infoBox}>
                    <Text
                      style={[
                        styles.userName,
                        isTop3 && styles.userNameTop3,
                        isMe && styles.userNameMe
                      ]}
                      numberOfLines={1}
                    >
                      {athlete.name}
                    </Text>
                    <TouchableOpacity
                      style={styles.tiebreakerBtn}
                      onPress={() => setSelectedTiebreakerAthlete({ ...athlete, position: positionLabel })}
                    >
                      <Text style={styles.tiebreakerBtnText}>⚖️ Desempate</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>

                {/* Pontuação Geral */}
                <View style={styles.pointsBox}>
                  <Text style={[styles.pointsValue, isTop3 && styles.pointsValueTop3]}>
                    {athlete.points}
                  </Text>
                  <Text style={styles.pointsLabel}>PTS</Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* 3. 🔭 TELESPECTADORES */}
      <View style={styles.sectionCard}>
        <Text style={styles.sectionTitle}>🔭 Telespectadores ({spectators.length})</Text>

        {spectators.length === 0 ? (
          <Text style={styles.emptyText}>Nenhum telespectador nesta liga no momento.</Text>
        ) : (
          spectators.map((spec) => (
            <TouchableOpacity
              key={spec.id || spec.user_id}
              style={styles.spectatorRow}
              onPress={() => onNavigateToProfile && onNavigateToProfile(spec.user_id)}
            >
              <Image source={{ uri: spec.avatar }} style={styles.spectatorAvatar} />
              <Text style={styles.spectatorName} numberOfLines={1}>{spec.name}</Text>
              <Text style={styles.spectatorTag}>{spec.status}</Text>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* MODAL DE DETALHAMENTO DE CRITÉRIOS DE DESEMPATE */}
      {selectedTiebreakerAthlete && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>
              ⚖️ Critérios de Desempate
            </Text>
            <Text style={styles.modalSubtitle}>
              {selectedTiebreakerAthlete.position} lugar — {selectedTiebreakerAthlete.name}
            </Text>

            <View style={styles.tieRow}>
              <Text style={styles.tieLabel}>📊 Banco de Pontos:</Text>
              <Text style={styles.tieValue}>{selectedTiebreakerAthlete.tiebreakers.bancoPontos} pts</Text>
            </View>
            <View style={styles.tieRow}>
              <Text style={styles.tieLabel}>👣 Passos Diários:</Text>
              <Text style={styles.tieValue}>{selectedTiebreakerAthlete.tiebreakers.passos}</Text>
            </View>
            <View style={styles.tieRow}>
              <Text style={styles.tieLabel}>🏃 KM Total:</Text>
              <Text style={styles.tieValue}>{selectedTiebreakerAthlete.tiebreakers.km} km</Text>
            </View>
            <View style={styles.tieRow}>
              <Text style={styles.tieLabel}>⏱️ Tempo em Atividade:</Text>
              <Text style={styles.tieValue}>{selectedTiebreakerAthlete.tiebreakers.tempo} min</Text>
            </View>

            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setSelectedTiebreakerAthlete(null)}
            >
              <Text style={styles.modalCloseText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

        {/* MODAL DE REGRAS DA LIGA */}
      {isRulesModalOpen && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, styles.rulesModalBox]}>
            <Text style={styles.modalTitle}>Regras de {currentLeagueName}</Text>
        
            <ScrollView style={styles.rulesScroll} contentContainerStyle={{ paddingBottom: 8 }}>

              {muralText && (
                <View style={styles.muralBox}>
                  <Text style={styles.muralLabel}>Mural do Administrador</Text>
                  <Text style={styles.muralText}>{muralText}</Text>
                </View>
              )}

              <View style={styles.periodBadgeRow}>
                <Text style={styles.periodBadgeLabel}>Periodicidade da liga:</Text>
                <Text style={styles.periodBadgeValue}>{durationLabel}</Text>
              </View>

              <View style={styles.ruleSection}>
                <Text style={styles.ruleSectionTitle}>Base da Competição</Text>
                <Text style={styles.ruleLine}>
                  • Teto diário: {baseRules.dailyPointsEnabled ? `${baseRules.dailyPointsMax || 0} pts (excesso vai para o banco)` : 'Desativado'}
                </Text>
                {(() => {
                  const tieLabels = {
                    banco: 'Banco de Pontos',
                    passos: 'Passos Diários',
                    km: 'KM Total Percorrido',
                    tempo: 'Tempo em Atividade'
                  };
                  const tieEntries = Object.entries(baseRules.desempates || {})
                    .filter(([, cfg]) => cfg && cfg.enabled)
                    .sort((a, b) => String(a[1]?.ordem || '9º').localeCompare(String(b[1]?.ordem || '9º'), 'pt-BR', { numeric: true }))
                    .map(([key, cfg]) => `${cfg.ordem || '?'} ${tieLabels[key] || key}`);

                  const lines = [];
                  if (baseRules.bonusInquebravelEnabled) {
                    lines.push(`• Bônus O Inquebrável: ${baseRules.bonusInquebravelDays || '?'} dias consecutivos = +${baseRules.bonusInquebravelPoints || '?'} pts`);
                  }
                  if (baseRules.bonusDespertaEnabled) {
                    lines.push(`• Bônus O Desperta: até ${baseRules.bonusDespertaHour || '05'}:${baseRules.bonusDespertaMin || '00'} = +${baseRules.bonusDespertaPoints || '?'} pts`);
                  }
                  if (baseRules.travaRepeticaoEnabled) {
                    lines.push(`• Trava de repetição: máx. ${baseRules.travaRepeticaoMax || '1'}x por modalidade ao dia`);
                  }
                  if (tieEntries.length > 0) {
                    lines.push(`• Critérios de desempate: ${tieEntries.join(' > ')}`);
                  }

                  return lines.map((txt, idx) => (
                    <Text key={idx} style={styles.ruleLine}>{txt}</Text>
                  ));
                })()}
              </View>

              <View style={styles.ruleSection}>
                <Text style={styles.ruleSectionTitle}>
                  Modalidades habilitadas ({enabledModalities.length})
                </Text>

                {enabledModalities.length === 0 ? (
                  <Text style={styles.emptyRulesText}>Nenhuma modalidade habilitada nesta liga.</Text>
                ) : (
                  <>
                    <View style={styles.modalityPickerWrap}>
                      <select
                        value={selectedRuleModality}
                        onChange={(e) => setSelectedRuleModality(e.target.value)}
                        style={{
                          width: '100%',
                          height: 36,
                          padding: '0 10px',
                          border: 'none',
                          outline: 'none',
                          fontSize: '13px',
                          fontWeight: 'bold',
                          color: '#0F172A',
                          backgroundColor: 'transparent',
                          cursor: 'pointer'
                        }}
                      >
                        {enabledModalities.map((mod) => (
                          <option key={mod.key} value={mod.key}>
                            {mod.label}
                          </option>
                        ))}
                      </select>
                    </View>

                    {activeModalityRule && (
                      <View style={styles.modalityCard}>
                        <Text style={styles.modalityTitle}>{activeModalityRule.label}</Text>
                        <Text style={styles.ruleLine}>• Pontuação: {activeModalityRule.pointsText}</Text>
                        <Text style={styles.ruleLine}>• Critério para alcançar os pontos: {activeModalityRule.criteriaText}</Text>
                      </View>
                    )}
                  </>
                )}
              </View>
            </ScrollView>

            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setIsRulesModalOpen(false)}>
              <Text style={styles.modalCloseText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#f8fafc', paddingBottom: 100 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 16,
    gap: 8
  },
  pageTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e3a8a', marginBottom: 2 },
  pageSubtitle: { fontSize: 12, color: '#64748b' },
  rankingList: { width: '100%' },
  rankCard: { flexDirection: 'row', backgroundColor: '#FFFFFF', padding: 12, borderRadius: 12, marginBottom: 10, alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0' },
  rankCardMe: { backgroundColor: '#fef08a', borderColor: '#facc15' },
  rankFirst: { borderLeftWidth: 5, borderLeftColor: '#facc15' },
  positionBox: { width: 40, alignItems: 'center', justifyContent: 'center' },
  positionText: { fontSize: 14, fontWeight: 'bold', color: '#64748b' },
  podiumText: { fontSize: 18 },
  userAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#cbd5e1', marginRight: 12 },
  infoBox: { flex: 1, justifyContent: 'center' },
  userName: { fontSize: 14, fontWeight: 'bold', color: '#1e293b', marginBottom: 2, textDecorationLine: 'underline' },
  userNameMe: { color: '#b45309' },
  userMedals: { fontSize: 11, color: '#64748b', marginTop: 2 },
  pointsBox: { alignItems: 'center', justifyContent: 'center', paddingLeft: 8 },
  pointsValue: { fontSize: 16, fontWeight: 'bold', color: '#1e3a8a' },
  pointsLabel: { fontSize: 10, color: '#64748b', fontWeight: 'bold' },
  emptyText: { fontSize: 13, color: '#64748b', fontStyle: 'italic', textAlign: 'center', marginTop: 20 },
  actionHeaderContainer: { alignSelf: 'flex-start' },
  smartBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41
  },
  smartBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: 'bold' },
  btnJoinChallenge: { backgroundColor: '#F97316' },
  btnSpectator: { backgroundColor: '#1E3A8A' },
  btnGray: { backgroundColor: '#94A3B8' },
  btnRequestMember: { backgroundColor: '#2563EB' },
btnCancelMember: { backgroundColor: '#DC2626' },
  leaguePickerBox: {
    backgroundColor: '#1e3a8a',
    padding: 10,
    borderRadius: 8,
    marginBottom: 16
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0'
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E3A8A', marginBottom: 4 },
  sectionSubtitle: { fontSize: 11, color: '#64748B', marginBottom: 12 },
  podiumRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  hallCard: { flex: 1, borderRadius: 10, padding: 10, alignItems: 'center' },
  hallMedal: { fontSize: 22, marginBottom: 4 },
  hallAvatar: { width: 34, height: 34, borderRadius: 17, marginBottom: 4, backgroundColor: '#CBD5E1' },
  hallName: { fontSize: 12, fontWeight: 'bold', color: '#1E293B', textAlign: 'center' },
  hallWins: { fontSize: 11, color: '#475569', marginTop: 2 },
  rankTop3Card: { paddingVertical: 14, borderWidth: 1.5, borderColor: '#CBD5E1' },
  positionTextTop3: { fontSize: 18, fontWeight: '900', color: '#1E3A8A' },
  clickableAthlete: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  userAvatarTop3: { width: 56, height: 56, borderRadius: 28 },
  userNameTop3: { fontSize: 16, fontWeight: '900' },
  pointsValueTop3: { fontSize: 20 },
  tiebreakerBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#EFF6FF',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    marginTop: 4
  },
  tiebreakerBtnText: { fontSize: 10, fontWeight: 'bold', color: '#1E3A8A' },
  spectatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9'
  },
  spectatorAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#CBD5E1', marginRight: 10 },
  spectatorName: { flex: 1, fontSize: 13, fontWeight: '600', color: '#1E293B', textDecorationLine: 'underline' },
  spectatorTag: { fontSize: 10, fontWeight: 'bold', color: '#475569', backgroundColor: '#E2E8F0', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 4 },
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    zIndex: 999999
  },
  modalBox: { width: '100%', maxWidth: 380, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 18 },
  modalTitle: { fontSize: 16, fontWeight: 'bold', color: '#1E3A8A', marginBottom: 4 },
  modalSubtitle: { fontSize: 12, color: '#64748B', marginBottom: 14 },
  tieRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  tieLabel: { fontSize: 13, color: '#334155', fontWeight: '600' },
  tieValue: { fontSize: 13, color: '#1E3A8A', fontWeight: 'bold' },
  modalCloseBtn: { marginTop: 16, backgroundColor: '#1E3A8A', paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  modalCloseText: { color: '#FFFFFF', fontSize: 13, fontWeight: 'bold' },
  rulesBtn: {
    marginTop: 6,
    backgroundColor: '#0F172A',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center'
  },
  rulesBtnText: { color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' },
  rulesModalBox: { maxWidth: 460, maxHeight: '85%' },
  muralBox: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
    marginBottom: 10
  },
  muralLabel: { fontSize: 11, fontWeight: 'bold', color: '#9A3412', marginBottom: 4 },
  muralText: { fontSize: 13, color: '#431407', lineHeight: 18 },
  periodBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EFF6FF',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10
  },
  periodBadgeLabel: { fontSize: 12, color: '#334155', fontWeight: '600' },
  periodBadgeValue: { fontSize: 12, color: '#1E3A8A', fontWeight: 'bold' },
  rulesScroll: { maxHeight: 380 },
  ruleSection: { marginBottom: 12 },
  ruleSectionTitle: { fontSize: 13, fontWeight: 'bold', color: '#1E3A8A', marginBottom: 6 },
  ruleLine: { fontSize: 12, color: '#334155', marginBottom: 3 },
  modalityCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8
  },
  modalityTitle: { fontSize: 13, fontWeight: 'bold', color: '#0F172A', marginBottom: 4 },
  emptyRulesText: { fontSize: 12, color: '#64748B', fontStyle: 'italic' },
  modalityPickerWrap: {
  borderWidth: 1,
  borderColor: '#CBD5E1',
  borderRadius: 8,
  backgroundColor: '#F8FAFC',
  marginBottom: 10,
  overflow: 'hidden'
}
});
