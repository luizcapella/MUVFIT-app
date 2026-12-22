// src/screens/RankingScreen.js
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity } from 'react-native';
import { supabase } from '../../supabaseClient';
import CustomPicker from '../components/CustomPicker';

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

  const currentLeagueId = activeChallengeId || challenges?.[0]?.id || null;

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

      setUserMembership(memData || null);

      // 2. Busca o status atual de inscrições da liga (Aberto/Fechado)
      const { data: ligData } = await supabase
        .from('challenges_v2')
        .select('status_inscription')
        .eq('id', currentLeagueId)
        .maybeSingle();

      if (ligData?.status_inscription) {
        setLeagueStatus(ligData.status_inscription);
      } else {
        setLeagueStatus('Aberto');
      }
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

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {/* CABEÇALHO COMPACTO COM BOTÃO DE STATUS NA PARTE SUPERIOR */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={styles.pageTitle}>🏆 Classificação da Liga</Text>
          <Text style={styles.pageSubtitle}>A pontuação é atualizada assim que os treinos são validados.</Text>
        </View>

        {/* BOTÃO MENOR, INTELIGENTE E ALINHADO NO TOPO */}
        <View style={styles.actionHeaderContainer}>
          {!userMembership || userMembership.status === 'TELESPECTADOR' ? (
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

      {sortedRanking.length === 0 ? (
        <Text style={styles.emptyText}>Nenhum participante pontuou neste desafio ainda.</Text>
      ) : (
        <View style={styles.rankingList}>
          {sortedRanking.map((member, index) => {
            const isPodium = index < 3;
            const isMe = member.user_id === currentUser?.id;
            const realProf = profiles?.find(p => p.id === member.user_id);

            return (
              <View
                key={member.id || index}
                style={[
                  styles.rankCard,
                  isMe && styles.rankCardMe,
                  index === 0 && styles.rankFirst
                ]}
              >
                {/* 1. POSIÇÃO NO RANKING */}
                <View style={styles.positionBox}>
                  <Text style={[styles.positionText, isPodium && styles.podiumText]}>
                    {isPodium ? podiumEmojis[index] : `${index + 1}º`}
                  </Text>
                </View>

                {/* 2. FOTO DO PERFIL */}
                <Image
                  source={{ uri: realProf?.avatar_url || 'https://placeholder.com' }}
                  style={styles.userAvatar}
                />

                {/* 3. APELIDO CLICÁVEL + MEDALHAS */}
                <View style={styles.infoBox}>
                  <TouchableOpacity
                    onPress={() => onNavigateToProfile && onNavigateToProfile(member.user_id)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.userName, isMe && styles.userNameMe]}>
                      {realProf?.nickname || 'Atleta MuvFit'} {isMe && '(Você)'}
                    </Text>
                  </TouchableOpacity>

                  <Text style={styles.userMedals}>
                    🥇 {member.gold_medals || 0}   🥈 {member.silver_medals || 0}   🥉 {member.bronze_medals || 0}
                  </Text>
                </View>

                {/* 4. PONTOS ACUMULADOS NA LIGA */}
                <View style={styles.pointsBox}>
                  <Text style={styles.pointsValue}>{member.ranking_points || 0}</Text>
                  <Text style={styles.pointsLabel}>pts</Text>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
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
  leaguePickerBox: {
    backgroundColor: '#1e3a8a',
    padding: 10,
    borderRadius: 8,
    marginBottom: 16
  }
});
