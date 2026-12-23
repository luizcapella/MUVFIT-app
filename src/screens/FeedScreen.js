// src/screens/FeedScreen.js
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, TextInput } from 'react-native';
import CustomPicker from '../components/CustomPicker';

function getLastClosedSeasonRange(leagueObj) {
  const rawPeriod =
    leagueObj?.rules?.base?.leagueDuration ||
    leagueObj?.rules?.base?.periodo ||
    leagueObj?.rules?.base?.period ||
    leagueObj?.rules?.base?.duration ||
    leagueObj?.rules?.base?.duracao ||
    leagueObj?.rules?.periodo ||
    leagueObj?.period ||
    leagueObj?.duration ||
    'mensal';
  const period = String(rawPeriod).toLowerCase();
  const now = new Date();

  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  if (period.includes('seman')) {
    const startCurrent = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()));
    const startPrev = new Date(startCurrent);
    startPrev.setDate(startPrev.getDate() - 7);
    const endPrev = endOfDay(new Date(startPrev.getFullYear(), startPrev.getMonth(), startPrev.getDate() + 6));
    const fmt = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    return { start: startPrev, end: endPrev, label: `Semana ${fmt(startPrev)} a ${fmt(endPrev)}` };
  }

  if (period.includes('anu')) {
    const prevYear = now.getFullYear() - 1;
    return {
      start: new Date(prevYear, 0, 1, 0, 0, 0, 0),
      end: new Date(prevYear, 11, 31, 23, 59, 59, 999),
      label: `Temporada ${prevYear}`
    };
  }

  // Mensal (padrão)
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const y = prevMonthDate.getFullYear();
  const m = prevMonthDate.getMonth();
  const start = new Date(y, m, 1, 0, 0, 0, 0);
  const end = new Date(y, m + 1, 0, 23, 59, 59, 999);
  const monthName = prevMonthDate.toLocaleDateString('pt-BR', { month: 'long' });
  const label = `${monthName.charAt(0).toUpperCase() + monthName.slice(1)}/${y}`;
  return { start, end, label };
}

export default function FeedScreen({ 
  feedPosts, 
  currentUser, 
  commentInputs, 
  setCommentInputs, 
  handleLikePost, 
  handleAddComment,
  challenges,
  activeChallengeId,
  setActiveChallengeId
}) {
  const currentLeagueObj = (challenges || []).find(c => String(c.id) === String(activeChallengeId));

  // Calcula automaticamente o Pódio da última temporada encerrada
  const lastSeasonPodium = React.useMemo(() => {
    if (!currentLeagueObj || !Array.isArray(feedPosts) || feedPosts.length === 0) return null;

    const range = getLastClosedSeasonRange(currentLeagueObj);
    const pointsByUser = {};

    feedPosts.forEach((post) => {
      const rawDate = post?.workout_date || post?.date || post?.created_at;
      if (!rawDate) return;
      const wd = new Date(String(rawDate).includes('T') ? rawDate : `${rawDate}T12:00:00`);
      if (isNaN(wd) || wd < range.start || wd > range.end) return;

      const userKey = String(post?.user_id || post?.user_nickname || post?.user_name || '');
      if (!userKey) return;

      const pts = Number(post?.points_computed || post?.points || 0);
      if (pts <= 0) return;

      if (!pointsByUser[userKey]) {
        pointsByUser[userKey] = {
          user_id: userKey,
          name: post?.user_nickname || post?.user_name || 'Atleta MuvFit',
          avatar: post?.user_avatar || 'https://picsum.photos/100',
          points: 0
        };
      }
      pointsByUser[userKey].points += pts;
    });

    const top3 = Object.values(pointsByUser)
      .sort((a, b) => b.points - a.points)
      .slice(0, 3);

    if (top3.length === 0) return null;
    return { label: range.label, winners: top3 };
  }, [currentLeagueObj, feedPosts]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.pageTitle}>🔥 Feed de Atividades</Text>

      {/* Seletor de Liga próprio do Feed */}
      {Array.isArray(challenges) && challenges.length > 0 && (
        <View style={styles.leaguePickerBox}>
          <CustomPicker
            label="🎯 Selecione a Liga:"
            selectedValue={activeChallengeId}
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

      {/* POST AUTOMÁTICO: PÓDIO DA ÚLTIMA TEMPORADA ENCERRADA */}
      {lastSeasonPodium && (
        <View style={styles.podiumPostCard}>
          <View style={styles.podiumHeader}>
            <Text style={styles.podiumBadge}>🏆 PÓDIO OFICIAL</Text>
            <Text style={styles.podiumSeasonLabel}>{lastSeasonPodium.label} (Encerrada)</Text>
          </View>
          <Text style={styles.podiumTitle}>Parabéns aos campeões da temporada!</Text>
          <View style={styles.podiumList}>
            {lastSeasonPodium.winners.map((winner, idx) => {
              const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉';
              const bgColor = idx === 0 ? '#FEF08A' : idx === 1 ? '#E2E8F0' : '#FED7AA';
              return (
                <View key={winner.user_id} style={[styles.podiumWinnerRow, { backgroundColor: bgColor }]}>
                  <Text style={styles.podiumMedal}>{medal}</Text>
                  <Image source={{ uri: winner.avatar }} style={styles.podiumAvatar} />
                  <Text style={styles.podiumWinnerName} numberOfLines={1}>{winner.name}</Text>
                  <Text style={styles.podiumWinnerPts}>{winner.points} pts</Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {feedPosts.length === 0 ? (
        <Text style={styles.emptyText}>Nenhum treino registrado ainda nesta liga. Seja o primeiro!</Text>
      ) : (
        feedPosts.map((post) => {
          const postCommentText = commentInputs[post.id] || '';

          return (
            <View key={post.id} style={styles.postCard}>
              {/* CABEÇALHO DO POST */}
              <View style={styles.userInfoRow}>
                <Image 
                  source={{ uri: post.user_avatar || 'https://picsum.photos' }} 
                  style={styles.userAvatar} 
                />
                <View>
                  <Text style={styles.userName}>{post.user_nickname || post.user_name || 'Atleta MuvFit'}</Text>
                  <Text style={styles.postDate}>{post.workout_date || 'Hoje'}</Text>
                </View>
              </View>

              {/* CONTEÚDO DO POST */}
              <Text style={styles.postActivity}>Realizou: <Text style={styles.activityBadge}>{post.activity}</Text></Text>
              {post.km_distance > 0 && (
                <Text style={styles.postDetail}>🏁 Distância: {post.km_distance} Km</Text>
              )}
              {post.caption ? <Text style={styles.postCaption}>{post.caption}</Text> : null}

              {/* IMAGEM DA EVIDÊNCIA (CRÍTICO PARA A COMPETIÇÃO) */}
              {post.evidence_url ? (
                <Image source={{ uri: post.evidence_url }} style={styles.evidenceImage} resizeMode="cover" />
              ) : (
                <View style={styles.noEvidenceBox}>
                  <Text style={styles.noEvidenceText}>⚠️ Nenhuma evidência de imagem anexada</Text>
                </View>
              )}

              {/* PONTUAÇÃO CONQUISTADA */}
              <View style={styles.pointsBadgeRow}>
                <Text style={styles.pointsText}>🏆 +{post.points_computed || 0} pts computados</Text>
              </View>

              {/* INTERAÇÕES (CURTIDAS) */}
              <View style={styles.interactionRow}>
                <TouchableOpacity style={styles.likeBtn} onPress={() => handleLikePost(post.id)}>
                  <Text style={styles.interactionText}>❤️ Curtir ({post.likes_count || 0})</Text>
                </TouchableOpacity>
              </View>

              {/* SEÇÃO DE COMENTÁRIOS */}
              <View style={styles.commentSection}>
                {post.comments && post.comments.map((comment, cIdx) => (
                  <Text key={cIdx} style={styles.commentItem}>
                    <Text style={styles.commentUser}>{comment.user_name}: </Text>
                    {comment.text}
                  </Text>
                ))}

                {/* CAMPO PARA ENVIAR COMENTÁRIO */}
                <View style={styles.addCommentRow}>
                  <TextInput
                    style={styles.commentInput}
                    placeholder="Adicione um comentário..."
                    value={postCommentText}
                    onChangeText={(txt) => setCommentInputs({ ...commentInputs, [post.id]: txt })}
                  />
                  <TouchableOpacity 
                    style={styles.sendCommentBtn}
                    onPress={() => {
                      if (!postCommentText.trim()) return;
                      handleAddComment(post.id, postCommentText);
                      setCommentInputs({ ...commentInputs, [post.id]: '' });
                    }}
                  >
                    <Text style={styles.sendCommentBtnText}>Enviar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#f8fafc' },
  pageTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e3a8a', marginBottom: 16 },
  leaguePickerBox: {
    backgroundColor: '#1e3a8a',
    padding: 10,
    borderRadius: 8,
    marginBottom: 16
  },
  podiumPostCard: {
    backgroundColor: '#1e3a8a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#f97316',
    elevation: 3
  },
  podiumHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6
  },
  podiumBadge: {
    backgroundColor: '#f97316',
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6
  },
  podiumSeasonLabel: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '600'
  },
  podiumTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 12
  },
  podiumList: {
    gap: 8
  },
  podiumWinnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 8
  },
  podiumMedal: {
    fontSize: 18
  },
  podiumAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#cbd5e1'
  },
  podiumWinnerName: {
    flex: 1,
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0f172a'
  },
  podiumWinnerPts: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#1e3a8a'
  },
  emptyText: { fontSize: 13, color: '#64748b', fontStyle: 'italic', textAlign: 'center', marginTop: 24 },
  postCard: { backgroundColor: '#ffffff', borderRadius: 12, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: '#e2e8f0', elevation: 2 },
  userInfoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  userAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#cbd5e1' },
  userName: { fontSize: 14, fontWeight: 'bold', color: '#1e3a8a' },
  postDate: { fontSize: 11, color: '#64748b' },
  postActivity: { fontSize: 13, color: '#334155', marginBottom: 4, fontWeight: '500' },
  activityBadge: { color: '#f97316', fontWeight: 'bold' },
  postDetail: { fontSize: 12, color: '#475569', marginBottom: 4 },
  postCaption: { fontSize: 13, color: '#1e293b', marginVertical: 6, lineHeight: 18 },
  evidenceImage: { width: '100%', height: 220, borderRadius: 8, marginTop: 8, backgroundColor: '#e2e8f0' },
  noEvidenceBox: { width: '100%', height: 60, backgroundColor: '#fee2e2', borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  noEvidenceText: { color: '#b91c1c', fontSize: 12, fontWeight: 'bold' },
  pointsBadgeRow: { marginTop: 12, backgroundColor: '#eff6ff', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6, alignSelf: 'flex-start' },
  pointsText: { color: '#1d4ed8', fontWeight: 'bold', fontSize: 12 },
  interactionRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#f1f5f9', marginTop: 12, paddingVertical: 8 },
  likeBtn: { paddingVertical: 4 },
  interactionText: { fontSize: 13, fontWeight: 'bold', color: '#475569' },
  commentSection: { backgroundColor: '#f8fafc', borderRadius: 8, padding: 10, marginTop: 4 },
  commentItem: { fontSize: 12, color: '#334155', marginBottom: 4, lineHeight: 16 },
  commentUser: { fontWeight: 'bold', color: '#1e3a8a' },
  addCommentRow: { flexDirection: 'row', gap: 8, marginTop: 8, alignItems: 'center' },
  commentInput: { flex: 1, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 6, fontSize: 12, color: '#0f172a' },
  sendCommentBtn: { backgroundColor: '#1e3a8a', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  sendCommentBtnText: { color: '#ffffff', fontSize: 12, fontWeight: 'bold' }
});
