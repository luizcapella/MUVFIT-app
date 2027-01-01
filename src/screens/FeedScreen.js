// src/screens/FeedScreen.js
import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, TextInput, Modal } from 'react-native';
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

function sanitizePhotoUri(raw) {
  if (typeof raw !== 'string') return null;
  const uri = raw.trim();
  if (!uri) return null;
  if (uri.startsWith('http://') || uri.startsWith('https://') || uri.startsWith('data:image/')) {
    return uri;
  }
  return null;
}

function getPostPhotos(post) {
  const list = [];
  if (Array.isArray(post?.all_photos)) {
    post.all_photos.forEach((item) => {
      const candidate = typeof item === 'string' ? item : item?.url;
      const uri = sanitizePhotoUri(candidate);
      if (uri && !list.includes(uri)) list.push(uri);
    });
  }
  const fallback = sanitizePhotoUri(post?.photo_evidence || post?.evidence_url || post?.image_url);
  if (fallback && !list.includes(fallback)) {
    list.unshift(fallback);
  }
  return list;
}

function formatPostDate(post) {
  const raw = post?.workout_date || post?.date || post?.created_at;
  if (!raw) return 'Hoje';
  const str = String(raw);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split('-');
    return `${d}/${m}/${y}`;
  }
  const dt = new Date(str);
  if (isNaN(dt.getTime())) return str;
  return dt.toLocaleDateString('pt-BR');
}

export default function FeedScreen({
  feedPosts,
  currentUser,
  commentInputs,
  setCommentInputs,
  handleLikePost,
  handleAddComment,
  challenges,
  memberships,
  activeChallengeId,
  setActiveChallengeId
}) {
  const linkedChallenges = React.useMemo(() => {
    const list = Array.isArray(challenges) ? challenges : [];
    const mems = Array.isArray(memberships) ? memberships : [];
    if (!currentUser?.id || list.length === 0) return [];

    const allowedIds = new Set(
      mems
        .filter((m) => String(m?.user_id ?? '') === String(currentUser.id))
        .map((m) => String(m?.league_id ?? m?.challenge_id ?? ''))
        .filter(Boolean)
    );

    return list.filter((c) => allowedIds.has(String(c?.id ?? '')));
  }, [challenges, memberships, currentUser?.id]);

  const currentLeagueObj = linkedChallenges.find(c => String(c.id) === String(activeChallengeId));

  // Estado para o Lightbox / Visualizador de Fotos
  const [lightboxVisible, setLightboxVisible] = React.useState(false);
  const [lightboxPhotos, setLightboxPhotos] = React.useState([]);
  const [lightboxIndex, setLightboxIndex] = React.useState(0);

  const openLightbox = (allPhotos, startIndex) => {
    setLightboxPhotos(allPhotos);
    setLightboxIndex(startIndex);
    setLightboxVisible(true);
  };

  const nextPhoto = () => {
    if (lightboxIndex < lightboxPhotos.length - 1) {
      setLightboxIndex((prev) => prev + 1);
    }
  };

  const prevPhoto = () => {
    if (lightboxIndex > 0) {
      setLightboxIndex((prev) => prev - 1);
    }
  };
  // Filtra estritamente pela liga ativa para evitar vazamento entre ligas
  const leagueFeedPosts = React.useMemo(() => {
    if (!Array.isArray(feedPosts)) return [];
    if (!activeChallengeId) return feedPosts;
    return feedPosts.filter(
      (post) => String(post?.challenge_id ?? '') === String(activeChallengeId)
    );
  }, [feedPosts, activeChallengeId]);

  // Calcula automaticamente o Pódio da última temporada encerrada
  const lastSeasonPodium = React.useMemo(() => {
    if (!currentLeagueObj || leagueFeedPosts.length === 0) return null;

    const range = getLastClosedSeasonRange(currentLeagueObj);
    const pointsByUser = {};

    leagueFeedPosts.forEach((post) => {
      const rawDate = post?.workout_date || post?.date || post?.created_at;
      if (!rawDate) return;
      const wd = new Date(String(rawDate).includes('T') ? rawDate : `${rawDate}T12:00:00`);
      if (isNaN(wd) || wd < range.start || wd > range.end) return;

      const userKey = String(post?.user_id || post?.user_nickname || post?.user_name || '');
      if (!userKey) return;

      const pts = Number(
        post?.points_to_ranking ?? post?.points_computed ?? post?.points ?? 0
      );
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
  }, [currentLeagueObj, leagueFeedPosts]);

  return (
    <>
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.pageTitle}>🔥 Feed de Atividades</Text>

      {/* Seletor de Liga próprio do Feed */}
      {Array.isArray(linkedChallenges) && linkedChallenges.length > 0 && (
        <View style={styles.leaguePickerBox}>
          <CustomPicker
            label="🎯 Selecione a Liga:"
            selectedValue={activeChallengeId}
            onValueChange={(val) => {
              if (setActiveChallengeId) setActiveChallengeId(val);
            }}
            options={linkedChallenges.map(c => ({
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

      {leagueFeedPosts.length === 0 ? (
        <Text style={styles.emptyText}>Nenhum treino registrado ainda nesta liga. Seja o primeiro!</Text>
      ) : (
        leagueFeedPosts.map((post) => {
          const postCommentText = (commentInputs && commentInputs[post.id]) || '';
          const photos = getPostPhotos(post);
          const rankingPts = Number(
            post?.points_to_ranking ?? post?.points_computed ?? post?.points ?? 0
          );
          const bankPts = Number(post?.points_to_bank ?? 0);
          const likesCount = Number(post?.likes ?? post?.likes_count ?? 0);
          const activityLabel = post?.activity || post?.activity_type || 'Treino';

          return (
            <View key={post.id} style={styles.postCard}>
              {/* CABEÇALHO DO POST */}
              <View style={styles.userInfoRow}>
                <Image
                  source={{ uri: post.user_avatar || 'https://picsum.photos/100' }}
                  style={styles.userAvatar}
                />
                <View>
                  <Text style={styles.userName}>{post.user_nickname || post.user_name || 'Atleta MuvFit'}</Text>
                  <Text style={styles.postDate}>{formatPostDate(post)}</Text>
                </View>
              </View>

              {/* CONTEÚDO DO POST */}
              <Text style={styles.postActivity}>
                Realizou: <Text style={styles.activityBadge}>{activityLabel}</Text>
              </Text>
              {Number(post.km_distance) > 0 && (
                <Text style={styles.postDetail}>🏁 Distância: {post.km_distance} Km</Text>
              )}
              {post.caption ? <Text style={styles.postCaption}>{post.caption}</Text> : null}

              {/* IMAGEM(NS) DA EVIDÊNCIA */}
              {photos.length > 0 ? (
                <View style={styles.collageContainer}>
                  {photos.length === 3 ? (
                    <View style={styles.photosGrid3}>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => openLightbox(photos, 0)}
                        style={styles.gridPhotoTopTouch}
                      >
                        <Image
                          source={{ uri: photos[0] }}
                          style={styles.gridPhotoTop}
                          resizeMode="cover"
                        />
                      </TouchableOpacity>
                      <View style={styles.gridBottomRow}>
                        <TouchableOpacity
                          activeOpacity={0.9}
                          onPress={() => openLightbox(photos, 1)}
                          style={styles.gridPhotoBottomTouch}
                        >
                          <Image
                            source={{ uri: photos[1] }}
                            style={styles.gridPhotoBottom}
                            resizeMode="cover"
                          />
                        </TouchableOpacity>
                        <TouchableOpacity
                          activeOpacity={0.9}
                          onPress={() => openLightbox(photos, 2)}
                          style={styles.gridPhotoBottomTouch}
                        >
                          <Image
                            source={{ uri: photos[2] }}
                            style={styles.gridPhotoBottom}
                            resizeMode="cover"
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : photos.length === 2 ? (
                    <View style={styles.gridBottomRow}>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => openLightbox(photos, 0)}
                        style={styles.gridPhotoBottomTouch}
                      >
                        <Image
                          source={{ uri: photos[0] }}
                          style={styles.gridPhotoBottom}
                          resizeMode="cover"
                        />
                      </TouchableOpacity>
                      <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={() => openLightbox(photos, 1)}
                        style={styles.gridPhotoBottomTouch}
                      >
                        <Image
                          source={{ uri: photos[1] }}
                          style={styles.gridPhotoBottom}
                          resizeMode="cover"
                        />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      activeOpacity={0.9}
                      onPress={() => openLightbox(photos, 0)}
                      style={styles.singlePhotoTouch}
                    >
                      <Image
                        source={{ uri: photos[0] }}
                        style={styles.evidenceImage}
                        resizeMode="cover"
                      />
                    </TouchableOpacity>
                  )}

                  <View style={styles.zoomIndicator}>
                    <Text style={styles.zoomIndicatorText}>🔍 Clique para ampliar</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.noEvidenceBox}>
                  <Text style={styles.noEvidenceText}>⚠️ Nenhuma evidência de imagem anexada</Text>
                </View>
              )}

              {/* PONTUAÇÃO CONQUISTADA */}
              <View style={styles.pointsBadgesContainer}>
                <View style={styles.pointsBadgeRow}>
                  <Text style={styles.pointsText}>🏆 +{rankingPts} pts computados</Text>
                </View>
                {bankPts > 0 && (
                  <View style={styles.bankBadgeRow}>
                    <Text style={styles.bankText}>🏦 +{bankPts} pts no banco</Text>
                  </View>
                )}
              </View>

              {/* INTERAÇÕES (CURTIDAS) */}
              <View style={styles.interactionRow}>
                <TouchableOpacity style={styles.likeBtn} onPress={() => handleLikePost && handleLikePost(post.id)}>
                  <Text style={styles.interactionText}>❤️ Curtir ({likesCount})</Text>
                </TouchableOpacity>
              </View>

              {/* SEÇÃO DE COMENTÁRIOS */}
              <View style={styles.commentSection}>
                {Array.isArray(post.comments) && post.comments.map((comment, cIdx) => (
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
                    onChangeText={(txt) => setCommentInputs && setCommentInputs({ ...commentInputs, [post.id]: txt })}
                  />
                  <TouchableOpacity
                    style={styles.sendCommentBtn}
                    onPress={() => {
                      if (!postCommentText.trim()) return;
                      if (handleAddComment) handleAddComment(post.id, postCommentText);
                      if (setCommentInputs) setCommentInputs({ ...commentInputs, [post.id]: '' });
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
{/* MODAL LIGHTBOX / ZOOM DE FOTOS */}
      <Modal
        visible={lightboxVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLightboxVisible(false)}
      >
        <View style={styles.lightboxBackdrop}>
          <View style={styles.lightboxHeader}>
            <Text style={styles.lightboxCounter}>
              Foto {lightboxIndex + 1} de {lightboxPhotos.length}
            </Text>
            <TouchableOpacity
              style={styles.lightboxCloseBtn}
              onPress={() => setLightboxVisible(false)}
            >
              <Text style={styles.lightboxCloseText}>✕ Fechar</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.lightboxBody}>
            {lightboxPhotos.length > 1 && lightboxIndex > 0 && (
              <TouchableOpacity style={[styles.navBtn, styles.navBtnLeft]} onPress={prevPhoto}>
                <Text style={styles.navBtnText}>◀</Text>
              </TouchableOpacity>
            )}

            <View style={styles.lightboxImageContainer}>
              {lightboxPhotos[lightboxIndex] && (
                <Image
                  source={{ uri: lightboxPhotos[lightboxIndex] }}
                  style={styles.lightboxImage}
                  resizeMode="contain"
                />
              )}
            </View>

            {lightboxPhotos.length > 1 && lightboxIndex < lightboxPhotos.length - 1 && (
              <TouchableOpacity style={[styles.navBtn, styles.navBtnRight]} onPress={nextPhoto}>
                <Text style={styles.navBtnText}>▶</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#f8fafc', paddingBottom: 40 },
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
  photosStack: { gap: 8, marginTop: 8 },
  collageContainer: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 650,
    marginTop: 10,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f1f5f9',
    position: 'relative',
  },
  photosGrid3: {
    width: '100%',
  },
  gridPhotoTopTouch: {
    width: '100%',
    height: 240,
  },
  gridPhotoTop: {
    width: '100%',
    height: '100%',
  },
  gridBottomRow: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 2,
    width: '100%',
  },
  gridPhotoBottomTouch: {
    flex: 1,
    height: 150,
  },
  gridPhotoBottom: {
    width: '100%',
    height: '100%',
  },
  singlePhotoTouch: {
    width: '100%',
    height: 280,
  },
  evidenceImage: {
    width: '100%',
    height: '100%',
  },
  zoomIndicator: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  zoomIndicatorText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
  },

  // Estilos do Lightbox
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'space-between',
  },
  lightboxHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 45,
    paddingBottom: 15,
    zIndex: 10,
  },
  lightboxCounter: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '600',
  },
  lightboxCloseBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  lightboxCloseText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  lightboxBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    paddingHorizontal: 16,
  },
  lightboxImageContainer: {
    flex: 1,
    height: '85%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lightboxImage: {
    width: '100%',
    height: '100%',
  },
  navBtn: {
    position: 'absolute',
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  navBtnLeft: {
    left: 20,
  },
  navBtnRight: {
    right: 20,
  },
  navBtnText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  noEvidenceBox: { width: '100%', height: 60, backgroundColor: '#fee2e2', borderRadius: 8, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  noEvidenceText: { color: '#b91c1c', fontSize: 12, fontWeight: 'bold' },
  pointsBadgesContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  pointsBadgeRow: { backgroundColor: '#eff6ff', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6 },
  pointsText: { color: '#1d4ed8', fontWeight: 'bold', fontSize: 12 },
  bankBadgeRow: { backgroundColor: '#fff7ed', paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6 },
  bankText: { color: '#c2410c', fontWeight: 'bold', fontSize: 12 },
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
