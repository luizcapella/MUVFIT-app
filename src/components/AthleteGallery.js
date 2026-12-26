import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView, Modal, TextInput, Alert, Platform } from 'react-native';
import { supabase } from '../../supabaseClient';

const STORAGE_PREFIX = 'muvfit_gallery_posts_v1_';

export default function AthleteGallery({
  isOpen,
  setIsOpen,
  userId,
  currentUser,
  challenges = [],
  onOpenLeagueRanking,
  onSelectLeague,
  setActiveChallengeId,
  isOwner: isOwnerProp
}) {
  const [fotosTreinos, setFotosTreinos] = useState([]);
  const [fotosExtras, setFotosExtras] = useState([]);
  const [carregando, setCarregando] = useState(false);

  // Modal de nova postagem (Vida Saudável)
  const [modalPostAberto, setModalPostAberto] = useState(false);
  const [novaLegenda, setNovaLegenda] = useState('');
  const [ligaSelecionada, setLigaSelecionada] = useState('');
  const [novaFotoUrl, setNovaFotoUrl] = useState('');
  const [enviando, setEnviando] = useState(false);

  const fetchedOnceRef = useRef(false);
  const challengesRef = useRef(challenges);
  challengesRef.current = challenges;

  const targetUserId = String(userId || currentUser?.id || '');
  const isOwner =
  typeof isOwnerProp === 'boolean'
    ? isOwnerProp
    : !userId || (currentUser?.id && String(userId) === String(currentUser.id));
  const storageKey = `${STORAGE_PREFIX}${targetUserId || 'anon'}`;

  const carregarFotosSupabase = async () => {
    setCarregando(true);
    try {
      const listaChallenges = challengesRef.current || [];
      let rows = [];

      if (targetUserId) {
        const byUser = await supabase
          .from('pending_workouts')
          .select('*')
          .eq('status', 'approved')
          .eq('user_id', targetUserId);

        if (!byUser.error && Array.isArray(byUser.data) && byUser.data.length > 0) {
          rows = byUser.data;
        } else {
          const byAthlete = await supabase
            .from('pending_workouts')
            .select('*')
            .eq('status', 'approved')
            .eq('athlete_id', targetUserId);

          if (!byAthlete.error && Array.isArray(byAthlete.data)) {
            rows = byAthlete.data;
          }
        }
      } else {
        const allApproved = await supabase
          .from('pending_workouts')
          .select('*')
          .eq('status', 'approved')
          .limit(60);

        if (!allApproved.error && Array.isArray(allApproved.data)) {
          rows = allApproved.data;
        }
      }

      const filtradas = rows
        .filter((w) => Boolean(w.evidence_url || w.photo_url || w.image_url || w.proof_url || w.avatar_url))
        .map((w) => {
          const leagueId = String(w.challenge_id || w.league_id || '');
          const leagueObj = listaChallenges.find((c) => String(c.id) === leagueId);
          const rawDate = String(w.workout_date || w.date || w.created_at || '').slice(0, 10);
          const parts = rawDate.split('-');
          const dataBR = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : rawDate;

          return {
            id: `workout-${w.id}`,
            url: w.evidence_url || w.photo_url || w.image_url || w.proof_url || w.avatar_url,
            modalidade: w.activity || 'Treino Aprovado',
            data: dataBR,
            leagueId,
            leagueName: leagueObj?.title || leagueObj?.name || w.challenge_title || (leagueId ? 'Ver Liga' : ''),
            isExtra: false
          };
        });

      setFotosTreinos(filtradas);
    } catch (err) {
      console.log('Erro ao carregar galeria:', err);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      fetchedOnceRef.current = false;
      setCarregando(false);
      return;
    }

    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        const saved = window.localStorage.getItem(storageKey);
        setFotosExtras(saved ? JSON.parse(saved) : []);
      } catch {
        setFotosExtras([]);
      }
    }

    if (!fetchedOnceRef.current) {
      fetchedOnceRef.current = true;
      carregarFotosSupabase();
    }
  }, [isOpen, targetUserId, storageKey]);

  if (!isOpen) return null;

  const abrirLiga = (leagueId) => {
    if (!leagueId) return;
    if (typeof onOpenLeagueRanking === 'function') {
      onOpenLeagueRanking(leagueId);
      return;
    }
    if (typeof onSelectLeague === 'function') {
      onSelectLeague(leagueId);
      return;
    }
    if (typeof setActiveChallengeId === 'function') {
      setActiveChallengeId(String(leagueId));
      if (typeof setIsOpen === 'function') setIsOpen(false);
    }
  };

  const removerFotoExtra = (postId) => {
    const executarRemocao = () => {
      const atualizada = fotosExtras.filter((item) => item.id !== postId);
      setFotosExtras(atualizada);
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(storageKey, JSON.stringify(atualizada));
      }
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Deseja apagar esta foto da galeria?')) executarRemocao();
      return;
    }

    Alert.alert('Apagar foto', 'Deseja apagar esta foto da galeria?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: executarRemocao }
    ]);
  };

  const handleUploadFoto = (usarCamera = false) => {
    if (!isOwner) return;
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      if (usarCamera) input.setAttribute('capture', 'environment');

      input.onchange = async (e) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;
        const file = files[0];

        setEnviando(true);
        try {
          const fileExt = file.name.split('.').pop();
          const fileName = `gallery-${currentUser?.id || 'user'}-${Date.now()}.${fileExt}`;

          const { error } = await supabase.storage
            .from('avatars')
            .upload(fileName, file, { cacheControl: '3600', upsert: true });

          if (error) {
            Alert.alert('Erro no Upload', error.message);
            return;
          }

          const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(fileName);
          setNovaFotoUrl(publicUrl);
        } finally {
          setEnviando(false);
        }
      };
      input.click();
    } catch (err) {
      console.log(err);
    }
  };

  const handleSalvarPost = async () => {
    if (!isOwner) return;
    if (!novaFotoUrl) {
      Alert.alert('Atenção', 'Selecione ou tire uma foto primeiro.');
      return;
    }

    setEnviando(true);
    try {
      const hoje = new Date();
      const dataBR = `${String(hoje.getDate()).padStart(2, '0')}/${String(hoje.getMonth() + 1).padStart(2, '0')}/${hoje.getFullYear()}`;
      const leagueObj = (challenges || []).find((c) => String(c.id) === String(ligaSelecionada));

      const novoPost = {
        id: `post-${Date.now()}`,
        url: novaFotoUrl,
        modalidade: novaLegenda.trim() || 'Vida Saudável',
        data: dataBR,
        leagueId: ligaSelecionada || '',
        leagueName: leagueObj?.title || leagueObj?.name || '',
        isExtra: true
      };

      const atualizada = [novoPost, ...fotosExtras];
      setFotosExtras(atualizada);
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(storageKey, JSON.stringify(atualizada));
      }

      if (ligaSelecionada && currentUser?.id) {
        const { error: feedErr } = await supabase.from('feed_posts').insert([{
          id: `gallery_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          user_id: String(currentUser.id),
          challenge_id: String(ligaSelecionada),
          user_name: currentUser?.full_name || currentUser?.nickname || 'Atleta',
          user_nickname: currentUser?.nickname || '',
          user_avatar: currentUser?.avatar_url || 'https://picsum.photos/100',
          activity_type: 'Vida Saudável',
          activity: 'Vida Saudável',
          caption: novaLegenda.trim() || 'Compartilhou um momento de vida saudável!',
          photo_evidence: novaFotoUrl,
          all_photos: [novaFotoUrl],
          duration_minutes: 0,
          points_to_ranking: 0,
          points_to_bank: 0,
          status: 'approved',
          created_at: new Date().toISOString(),
          likes: 0,
          comments: []
        }]);

        if (feedErr) {
          console.log('Aviso ao publicar foto extra no feed_posts:', feedErr);
        }
      }

      setNovaFotoUrl('');
      setNovaLegenda('');
      setLigaSelecionada('');
      setModalPostAberto(false);
    } catch (err) {
      console.log('Erro ao salvar postagem:', err);
    } finally {
      setEnviando(false);
    }
  };

  const todasAsFotos = [
    ...fotosExtras.map((f) => ({ ...f, isExtra: true })),
    ...fotosTreinos
  ];

  return (
    <View style={{ backgroundColor: '#F1F5F9', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', padding: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <TouchableOpacity
          onPress={carregarFotosSupabase}
          disabled={carregando}
          style={{ backgroundColor: '#E2E8F0', paddingVertical: 7, paddingHorizontal: 10, borderRadius: 6 }}
        >
          <Text style={{ color: '#1E3A8A', fontSize: 11, fontWeight: '700' }}>
            {carregando ? '⏳ Atualizando...' : '🔄 Atualizar'}
          </Text>
        </TouchableOpacity>

        {isOwner && (
          <TouchableOpacity
            onPress={() => setModalPostAberto(true)}
            style={{ backgroundColor: '#F97316', paddingVertical: 8, paddingHorizontal: 14, borderRadius: 6 }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>
              📸 + Postar Foto (Vida Saudável)
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={{ maxHeight: 340 }} nestedScrollEnabled={true}>
        {carregando && todasAsFotos.length === 0 ? (
          <Text style={{ padding: 12, fontSize: 13, color: '#64748B', textAlign: 'center' }}>
            Carregando fotos...
          </Text>
        ) : todasAsFotos.length === 0 ? (
          <Text style={{ padding: 12, fontSize: 13, color: '#94A3B8', textAlign: 'center', fontStyle: 'italic' }}>
            Nenhuma foto publicada ainda. Envie seus treinos ou poste um momento saudável! 📸
          </Text>
        ) : (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-start' }}>
            {todasAsFotos.map((item) => (
              <View
                key={item.id}
                style={{ width: '30%', minWidth: 95, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', padding: 5, alignItems: 'center', marginBottom: 4, position: 'relative' }}
              >
                {isOwner && item.isExtra && (
                  <TouchableOpacity
                    onPress={() => removerFotoExtra(item.id)}
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      zIndex: 2,
                      backgroundColor: 'rgba(185, 28, 28, 0.9)',
                      borderRadius: 12,
                      paddingHorizontal: 6,
                      paddingVertical: 2
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>✕</Text>
                  </TouchableOpacity>
                )}

                <Image
                  source={{ uri: item.url }}
                  style={{ width: '100%', aspectRatio: 1, borderRadius: 6, backgroundColor: '#CBD5E1' }}
                />
                <View style={{ marginTop: 5, alignItems: 'center', width: '100%' }}>
                  <Text numberOfLines={1} style={{ fontSize: 10, fontWeight: '700', color: '#334155' }}>
                    {item.modalidade}
                  </Text>
                  <Text style={{ fontSize: 9, color: '#64748B', fontWeight: '600', marginBottom: 3 }}>
                    {item.data}
                  </Text>

                  {Boolean(item.leagueId) && (
                    <TouchableOpacity
                      onPress={() => abrirLiga(item.leagueId)}
                      style={{ backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 4, paddingVertical: 2, paddingHorizontal: 6, width: '100%' }}
                    >
                      <Text numberOfLines={1} style={{ fontSize: 9, color: '#1E3A8A', fontWeight: 'bold', textAlign: 'center' }}>
                        🏆 {item.leagueName || 'Ver Liga'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal transparent={true} visible={modalPostAberto} animationType="fade" onRequestClose={() => setModalPostAberto(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.7)', justifyContent: 'center', alignItems: 'center', padding: 16 }}>
          <View style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: 400, borderRadius: 12, padding: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 15, fontWeight: '800', color: '#1E3A8A' }}>📸 Postar Foto na Galeria</Text>
              <TouchableOpacity onPress={() => setModalPostAberto(false)}>
                <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#64748B' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
              <TouchableOpacity
                onPress={() => handleUploadFoto(true)}
                style={{ flex: 1, backgroundColor: '#1E3A8A', paddingVertical: 9, borderRadius: 6, alignItems: 'center' }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>📷 Câmera</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleUploadFoto(false)}
                style={{ flex: 1, backgroundColor: '#475569', paddingVertical: 9, borderRadius: 6, alignItems: 'center' }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '700' }}>🖼️ Galeria</Text>
              </TouchableOpacity>
            </View>

            {Boolean(novaFotoUrl) && (
              <Image
                source={{ uri: novaFotoUrl }}
                style={{ width: '100%', height: 150, borderRadius: 8, marginBottom: 10, backgroundColor: '#E2E8F0' }}
                resizeMode="cover"
              />
            )}

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#1E3A8A', marginBottom: 4 }}>Legenda (opcional):</Text>
            <TextInput
              value={novaLegenda}
              onChangeText={setNovaLegenda}
              placeholder="Ex: Café saudável antes do treino!"
              style={{ borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 6, paddingHorizontal: 10, height: 38, fontSize: 13, marginBottom: 10, backgroundColor: '#F8FAFC' }}
            />

            <Text style={{ fontSize: 12, fontWeight: '700', color: '#1E3A8A', marginBottom: 4 }}>
              Marcar Liga (envia também para o Feed da liga):
            </Text>
            <ScrollView horizontal={true} showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
              <TouchableOpacity
                onPress={() => setLigaSelecionada('')}
                style={{
                  paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6, marginRight: 6,
                  backgroundColor: ligaSelecionada === '' ? '#1E3A8A' : '#F1F5F9',
                  borderWidth: 1, borderColor: '#CBD5E1'
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: ligaSelecionada === '' ? '#FFFFFF' : '#334155' }}>
                  Nenhuma
                </Text>
              </TouchableOpacity>
              {(challenges || []).map((c) => {
                const active = String(ligaSelecionada) === String(c.id);
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => setLigaSelecionada(String(c.id))}
                    style={{
                      paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6, marginRight: 6,
                      backgroundColor: active ? '#F97316' : '#F1F5F9',
                      borderWidth: 1, borderColor: active ? '#F97316' : '#CBD5E1'
                    }}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : '#334155' }}>
                      {c.title || c.name || 'Liga'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <TouchableOpacity
              onPress={handleSalvarPost}
              disabled={enviando}
              style={{ backgroundColor: '#16A34A', paddingVertical: 12, borderRadius: 6, alignItems: 'center' }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '800' }}>
                {enviando ? 'ENVIANDO...' : 'PUBLICAR FOTO'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
