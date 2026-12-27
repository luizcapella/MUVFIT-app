// src/screens/LigasScreen.js (Parte 1 de 3)
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Share } from 'react-native';
import { supabase } from '../../supabaseClient';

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
export default function LigasScreen({ challenges, memberships, currentUser, handleSignOut, fetchDataFromSupabase, setSelectedLeagueFilter }) {
  const [isAdminSectionOpen, setIsAdminSectionOpen] = useState(true);
  const [isParticipantSectionOpen, setIsParticipantSectionOpen] = useState(true);
  const [isInvitesSectionOpen, setIsInvitesSectionOpen] = useState(true);

  const [newTitle, setNewTitle] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [invitesReceived, setInvitesReceived] = useState([]);
  const [myMemberships, setMyMemberships] = useState([]);

  // Busca em tempo real as ligas em que o usuário já foi aprovado pelo Admin
  React.useEffect(() => {
    async function loadMyApprovedLeagues() {
      if (!currentUser?.id) return;
      try {
        const { data, error } = await supabase
          .from('league_memberships')
          .select('league_id, status')
          .eq('user_id', currentUser.id)
          .in('status', ['TELESPECTADOR', 'ATLETA PENDENTE', 'ATLETA ATIVO']);

        if (!error && data) {
          setMyMemberships(data);
        }
      } catch (err) {
        console.log('Erro ao buscar minhas ligas aprovadas:', err);
      }
    }
    loadMyApprovedLeagues();
  }, [currentUser?.id, challenges]);
 // Captura automaticamente o parâmetro ?convite=<ID> da URL na Web
  const [dismissedInviteIds, setDismissedInviteIds] = useState([]);

  React.useEffect(() => {
    if (typeof window === 'undefined' || !challenges || challenges.length === 0) return;

    const params = new URLSearchParams(window.location.search);
    const inviteLeagueId = params.get('convite');
    if (!inviteLeagueId) return;

    const foundLeague = challenges.find(c => String(c.id) === String(inviteLeagueId));
    if (!foundLeague) return;

    // Evita mostrar convite para liga que o próprio usuário criou
    const isCreator = foundLeague.creator_id === currentUser?.id || foundLeague.created_by === currentUser?.id;
    if (isCreator) return;

    // Evita mostrar convite se já faz parte da liga ou recusou nesta sessão
    const alreadyMember = myMemberships.some(m => String(m.league_id) === String(foundLeague.id));
    const wasDismissed = dismissedInviteIds.some(id => String(id) === String(foundLeague.id));
    if (alreadyMember || wasDismissed) return;

    setInvitesReceived(prev => {
      if (prev.some(item => String(item.id) === String(foundLeague.id))) return prev;
      return [...prev, foundLeague];
    });
    setIsInvitesSectionOpen(true);
  }, [challenges, currentUser?.id, myMemberships, dismissedInviteIds]);
    // --- ESTADOS DA JANELA DE PESQUISA FLUTUANTE ---
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilter, setSearchFilter] = useState('Todos'); // 'Todos', 'Usuários', 'Ligas'
  const [allUsersList, setAllUsersList] = useState([]);
  const [searchResults, setSearchResults] = useState({ users: [], leagues: [] });

  // Busca inicial de usuários cadastrados no app para o filtro de pesquisa
  React.useEffect(() => {
    async function fetchUsers() {
      try {
        const { data } = await supabase.from('profiles').select('id, nickname, avatar_url');
        if (data) setAllUsersList(data);
      } catch (err) {
        console.log('Erro ao carregar usuários para busca:', err);
      }
    }
    fetchUsers();
  }, []);

  // Função dinâmica que processa a digitação e aplica os filtros escolhidos
  const handleSearchTextChange = (text) => {
    setSearchQuery(text);
    if (!text.trim()) {
      setSearchResults({ users: [], leagues: [] });
      return;
    }

    const term = text.toLowerCase();

    // Filtra Usuários (da tabela profiles carregada na inicialização)
    const filteredUsers = allUsersList.filter(u => 
      u.nickname?.toLowerCase().includes(term)
    );

    // Filtra Ligas (puxando da propriedade global de desafios recebida pelo App.js)
    const filteredLeagues = (desafios || []).filter(l => 
      l.name?.toLowerCase().includes(term) || l.titulo?.toLowerCase().includes(term)
    );

    setSearchResults({
      users: searchFilter === 'Ligas' ? [] : filteredUsers,
      leagues: searchFilter === 'Usuários' ? [] : filteredLeagues
    });
  };


  // 1. FUNÇÃO: CRIAR DESAFIO / LIGA REAL CONECTADA (já inclui o criador como TELESPECTADOR)
  async function handleCreateChallenge() {
    if (!newTitle.trim()) {
      Alert.alert('Atenção', 'Por favor, digite o nome da liga.');
      return;
    }
    setIsCreating(true);
    try {
      const leagueName = newTitle.trim();

      // Aciona o gatilho RPC puro criado no banco de dados
      const { error } = await supabase.rpc('criar_desafio_direto', {
        nome_liga: leagueName,
        criador_id: currentUser?.id
      });

      if (error) {
        Alert.alert('Erro ao criar liga', error.message);
        return;
      }

      // Busca o ID da liga recém-criada para vincular o criador como TELESPECTADOR
      const { data: createdLeague } = await supabase
        .from('challenges_v2')
        .select('id')
        .eq('title', leagueName)
        .eq('creator_id', currentUser?.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (createdLeague?.id && currentUser?.id) {
        const { error: memError } = await supabase
          .from('league_memberships')
          .insert([{
            user_id: currentUser.id,
            league_id: createdLeague.id,
            status: 'TELESPECTADOR'
          }]);

        if (memError) {
          console.log('Aviso ao vincular criador como telespectador:', memError.message);
        }
      }

      Alert.alert('Sucesso! 🏆', `A liga "${leagueName}" foi criada com sucesso!`);
      setNewTitle('');
      if (fetchDataFromSupabase) {
        await fetchDataFromSupabase();
      }
    } catch (err) {
      console.log('Erro interno na gravação:', err);
    } finally {
      setIsCreating(false);
    }
  }

  // 2. FUNÇÃO: ALTERAR STATUS DE INSCRIÇÃO (ABERTO / FECHADO) REAL CONECTADA
  async function handleToggleInscription(challengeId, currentStatus) {
    const nextStatus = currentStatus === 'Fechado' ? 'Aberto' : 'Fechado';
    try {
      const { error } = await supabase
        .from('challenges_v2')
        .update({ status_inscription: nextStatus })
        .eq('id', challengeId);

      if (error) {
        Alert.alert('Erro ao mudar status', error.message);
        return;
      }

      Alert.alert('Status Alterado! ⚙️', `As inscrições para esta liga agora estão: ${nextStatus}`);
      if (fetchDataFromSupabase) await fetchDataFromSupabase();
    } catch (err) {
      console.log(err);
    }
  }
  // 3. FUNÇÃO: REMOVER LIGA DEFINITIVAMENTE DO BANCO DE DADOS
  async function handleRemoveChallenge(challengeId) {
    const confirmDelete = typeof window !== 'undefined'
      ? window.confirm('Tem certeza de que deseja deletar permanentemente esta liga do MuvFit?')
      : true;

    if (!confirmDelete) return;

    try {
      const { error } = await supabase
        .from('challenges_v2')
        .delete()
        .eq('id', challengeId);

      if (error) {
        alert(`Erro ao remover: ${error.message}`);
        return;
      }

      alert('Liga excluída com sucesso!');
      if (fetchDataFromSupabase) await fetchDataFromSupabase();
    } catch (err) {
      console.log('Erro ao excluir liga:', err);
    }
  }

  // 3.5 FUNÇÃO: EDITAR NOME DA LIGA (Restrito ao Criador/Admin)
  async function handleEditLeagueName(challengeId, currentTitle) {
    const newTitle = typeof window !== 'undefined'
      ? window.prompt('Digite o novo nome para a liga:', currentTitle)
      : null;

    if (!newTitle || !newTitle.trim() || newTitle.trim() === currentTitle) {
      return;
    }

    const trimmedTitle = newTitle.trim();

    const { error } = await supabase
      .from('challenges_v2')
      .update({ title: trimmedTitle })
      .eq('id', challengeId);

    if (error) {
      alert(`Erro ao atualizar o nome da liga: ${error.message}`);
      return;
    }

    // Atualiza a lista na tela imediatamente (sem precisar recarregar a página)
    if (typeof setChallenges === 'function') {
      setChallenges(prev =>
        prev.map(c => String(c.id) === String(challengeId) ? { ...c, title: trimmedTitle, name: trimmedTitle } : c)
      );
    }

    // Sincroniza com o banco em segundo plano
    if (typeof fetchDataFromSupabase === 'function') {
      await fetchDataFromSupabase();
    }
  }
  
  // 4. FUNÇÃO: COMPARTILHAR LINK DE CONVITE NATIVO / WEB
  async function handleInviteShare(challengeTitle, challengeId) {
    const inviteUrl = `https://muvfit-app.vercel.app/?convite=${challengeId}`;
    const shareMessage = `Venha participar da minha liga "${challengeTitle}" no MuvFit! Acesse pelo link: ${inviteUrl}`;

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && !navigator.share) {
        await navigator.clipboard.writeText(inviteUrl);
        alert(`Link de convite copiado!\n\n${inviteUrl}`);
        return;
      }

      await Share.share({
        message: shareMessage,
        url: inviteUrl,
      });
    } catch (error) {
      if (typeof window !== 'undefined') {
        window.prompt('Copie o link de convite abaixo:', inviteUrl);
      }
      console.log(error.message);
    }
  }
function clearInviteQueryParam() {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has('convite')) return;
    url.searchParams.delete('convite');
    const nextSearch = url.searchParams.toString();
    const nextUrl = `${url.pathname}${nextSearch ? `?${nextSearch}` : ''}${url.hash || ''}`;
    window.history.replaceState({}, '', nextUrl);
  }
  return (
    <ScrollView contentContainerStyle={styles.container}>

    
      {/* BOX: CRIAR NOVO DESAFIO */}
      <View style={styles.createCard}>
        <Text style={styles.cardHeader}>🟩 Criar Novo Desafio</Text>
        <View style={styles.row}>
          <TextInput
            style={styles.input}
            placeholder="Nome da Liga / Desafio"
            value={newTitle}
            onChangeText={setNewTitle}
          />
          <TouchableOpacity style={styles.createBtn} onPress={handleCreateChallenge} disabled={isCreating}>
            <Text style={styles.createBtnText}>{isCreating ? '...' : 'Criar'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* ABA: LIGAS QUE ADMINISTRA */}
      <TouchableOpacity style={styles.accordionHeader} onPress={() => setIsAdminSectionOpen(!isAdminSectionOpen)}>
        <Text style={styles.accordionTitle}>🔑 Ligas Que Administra</Text>
        <Text style={styles.accordionArrow}>{isAdminSectionOpen ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {isAdminSectionOpen && (
        <View style={styles.accordionContent}>
                    {(!challenges || challenges.filter(c => (c.creator_id === currentUser?.id || c.created_by === currentUser?.id)).length === 0) ? (
            <Text style={styles.emptyText}>Você não administra nenhuma liga atualmente.</Text>
          ) : (
          challenges.filter(c => (c.creator_id === currentUser?.id || c.created_by === currentUser?.id)).map((liga) => {
             const effectiveStatus = getEffectiveInscriptionStatus(liga);
const isOpen = effectiveStatus === 'Aberto';
              return (
                <View key={liga.id} style={styles.ligaRow}>
                  <View style={styles.ligaMeta}>
                    <TouchableOpacity onPress={() => {
                      if (setSelectedLeagueFilter) setSelectedLeagueFilter(liga.id);
                      Alert.alert('MuvFit Ligas 🏆', `Você ativou a visualização da liga: ${liga.title}. O desempenho detalhado dela já foi carregado na aba Atleta!`);
                    }}>
                      <Text style={styles.ligaTitleLink}>{liga.title}</Text>
                    </TouchableOpacity>
                    <Text style={styles.ligaDate}>Criada em: {liga.created_at ? liga.created_at.substring(0, 10) : '2026-09-28'}</Text>
                  </View>

                  <View style={styles.actionRow}>
                    <TouchableOpacity 
                      style={[styles.statusBtn, isOpen ? styles.btnOpen : styles.btnClose]}
                     onPress={() => handleToggleInscription(liga.id, effectiveStatus)}
                    >
                      <Text style={styles.statusBtnText}>{isOpen ? 'Aberto' : 'Fechado'}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.iconBtn} onPress={() => handleInviteShare(liga.title, liga.id)}>
                      <Text style={styles.iconText}>🔗</Text>
                    </TouchableOpacity>

        <TouchableOpacity style={styles.iconBtn} onPress={() => handleEditLeagueName(liga.id, liga.title)}>
  <Text style={styles.iconText}>✏️</Text>
</TouchableOpacity>
        
                    <TouchableOpacity style={styles.iconBtn} onPress={() => handleRemoveChallenge(liga.id)}>
                      <Text style={styles.iconText}>🗑️</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}

{/* ABA: CONVITES RECEBIDOS */}
      <TouchableOpacity style={styles.accordionHeader} onPress={() => setIsInvitesSectionOpen(!isInvitesSectionOpen)}>
        <Text style={styles.accordionTitle}>📩 Convites Recebidos ({invitesReceived.length})</Text>
        <Text style={styles.accordionArrow}>{isInvitesSectionOpen ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {isInvitesSectionOpen && (
        <View style={styles.accordionContent}>
          {invitesReceived.length === 0 ? (
            <Text style={styles.emptyText}>Nenhum convite pendente no momento.</Text>
          ) : (
            invitesReceived.map((convite) => (
              <View key={convite.id} style={styles.ligaRow}>
                <View style={styles.ligaMeta}>
                  <Text style={styles.ligaTitleLink}>{convite.title}</Text>
                  <Text style={styles.ligaDate}>Convite para participar desta liga</Text>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.statusBtn, styles.btnOpen]}
                    onPress={async () => {
                      try {
                        const { error } = await supabase
                          .from('league_memberships')
                          .insert([
                            {
                              league_id: convite.id,
                              user_id: currentUser?.id,
                              status: 'Aguardando Aprovação do Admin'
                            }
                          ]);

                        if (error) {
                          alert(`Erro ao enviar solicitação: ${error.message}`);
                          return;
                        }

                        clearInviteQueryParam();
                        setDismissedInviteIds(prev =>
                          prev.some(id => String(id) === String(convite.id)) ? prev : [...prev, convite.id]
                        );
                        setInvitesReceived(prev => prev.filter(item => String(item.id) !== String(convite.id)));
                        alert(`Solicitação enviada para o administrador da liga: ${convite.title}!`);
                        if (fetchDataFromSupabase) await fetchDataFromSupabase();
                      } catch (err) {
                        console.log('Erro ao aceitar convite:', err);
                      }
                    }}
                  >
                    <Text style={styles.statusBtnText}>ACEITAR</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.statusBtn, styles.btnClose]}
                    onPress={() => {
                      clearInviteQueryParam();
                      setDismissedInviteIds(prev =>
                        prev.some(id => String(id) === String(convite.id)) ? prev : [...prev, convite.id]
                      );
                      setInvitesReceived(prev => prev.filter(item => String(item.id) !== String(convite.id)));
                    }}
                  >
                    <Text style={styles.statusBtnText}>RECUSAR</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      )}
      {/* ABA: LIGAS EM QUE PARTICIPO */}
      <TouchableOpacity style={styles.accordionHeader} onPress={() => setIsParticipantSectionOpen(!isParticipantSectionOpen)}>
        <Text style={styles.accordionTitle}>⚡ Ligas em que Participo</Text>
        <Text style={styles.accordionArrow}>{isParticipantSectionOpen ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {isParticipantSectionOpen && (
        <View style={styles.accordionContent}>
        {(!challenges || challenges.filter(c => c.creator_id !== currentUser?.id && c.created_by !== currentUser?.id && myMemberships.some(m => String(m.league_id) === String(c.id))).length === 0) ? (
            <Text style={styles.emptyText}>Você não está participando de outras ligas ainda.</Text>
          ) : (
            challenges.filter(c => c.creator_id !== currentUser?.id && c.created_by !== currentUser?.id && myMemberships.some(m => String(m.league_id) === String(c.id))).map((liga) => {
              const isOpen = getEffectiveInscriptionStatus(liga) === 'Aberto';
              return (
                <View key={liga.id} style={styles.ligaRow}>
                  <View style={styles.ligaMeta}>
                    <TouchableOpacity onPress={() => {
                      if (setSelectedLeagueFilter) setSelectedLeagueFilter(liga.id);
                      Alert.alert('MuvFit Ligas 🏆', `Você ativou a visualização da liga: ${liga.title}. O desempenho detalhado dela já foi carregado na aba Atleta!`);
                    }}>
                      <Text style={styles.ligaTitleLink}>{liga.title}</Text>
                    </TouchableOpacity>
                    <Text style={styles.ligaDate}>Criada em: {liga.created_at ? liga.created_at.substring(0, 10) : '2026-09-28'}</Text>
                  </View>

                  <View style={styles.actionRow}>
                    <View style={[styles.statusFeedback, isOpen ? styles.feedbackOpen : styles.feedbackClose]}>
                      <Text style={styles.statusBtnText}>{isOpen ? 'Aberto' : 'Fechado'}</Text>
                    </View>
                    <TouchableOpacity style={styles.iconBtn} onPress={() => handleInviteShare(liga.title, liga.id)}>
                      <Text style={styles.iconText}>🔗</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#f8fafc', paddingBottom: 100 },
  headerTopBarRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, backgroundColor: '#1e3a8a', padding: 12, borderRadius: 8 },
  headerTopBarTitle: { color: '#ffffff', fontSize: 15, fontWeight: 'bold' },
  signOutTopBtn: { backgroundColor: '#dc2626', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 6 },
  signOutTopBtnText: { color: '#ffffff', fontSize: 11, fontWeight: 'bold' },
  createCard: { backgroundColor: '#ffffff', padding: 14, borderRadius: 10, marginBottom: 16, borderWidth: 1, borderColor: '#cbd5e1' },
  cardHeader: { fontSize: 13, fontWeight: 'bold', color: '#1e3a8a', marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, backgroundColor: '#f1f5f9', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 6, paddingHorizontal: 10, height: 40, fontSize: 13, color: '#0f172a' },
  createBtn: { backgroundColor: '#f97316', paddingHorizontal: 18, borderRadius: 6, justifyContent: 'center' },
  createBtnText: { color: '#ffffff', fontWeight: 'bold', fontSize: 13 },
  accordionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#e2e8f0', padding: 12, borderRadius: 8, marginTop: 12 },
  accordionTitle: { fontSize: 13, fontWeight: 'bold', color: '#1e3a8a' },
  accordionArrow: { fontSize: 11, color: '#475569' },
  accordionContent: { backgroundColor: '#ffffff', borderBottomLeftRadius: 8, borderBottomRightRadius: 8, padding: 10, borderWidth: 1, borderColor: '#e2e8f0', borderTopWidth: 0 },
  emptyText: { fontSize: 12, color: '#64748b', fontStyle: 'italic', padding: 6 },
  ligaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  ligaMeta: { flex: 1, gap: 2, marginRight: 8 },
  ligaTitleLink: { fontSize: 14, fontWeight: 'bold', color: '#f97316', textDecorationLine: 'underline' },
  ligaDate: { fontSize: 11, color: '#64748b' },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusBtn: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 4, minWidth: 65, alignItems: 'center' },
  statusFeedback: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 4, minWidth: 65, alignItems: 'center' },
  btnOpen: { backgroundColor: '#22c55e' },
  btnClose: { backgroundColor: '#dc2626' },
  feedbackOpen: { backgroundColor: '#16a34a' },
  feedbackClose: { backgroundColor: '#b91c1c' },
  statusBtnText: { color: '#ffffff', fontSize: 11, fontWeight: 'bold' },
  iconBtn: { backgroundColor: '#f1f5f9', width: 32, height: 32, borderRadius: 6, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#cbd5e1' },
  iconText: { fontSize: 13 },
    searchHeaderSection: { width: '100%', marginBottom: 16, zIndex: 999 },
  triggerSearchBtn: { width: '100%', backgroundColor: '#1e3a8a', paddingVertical: 12, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  triggerSearchBtnText: { color: '#ffffff', fontSize: 13, fontWeight: 'bold' },
  floatingSearchOverlay: { position: 'absolute', top: 50, left: 0, right: 0, backgroundColor: '#ffffff', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: '#cbd5e1', zIndex: 1000, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 4.65, elevation: 8 },
  searchBoxHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  searchBoxTitle: { fontSize: 14, fontWeight: 'bold', color: '#1e3a8a' },
  closeSearchBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  closeSearchBtnText: { fontSize: 12, color: '#ef4444', fontWeight: 'bold' },
  searchInputField: { width: '100%', height: 40, borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, paddingHorizontal: 12, fontSize: 13, color: '#1e293b', backgroundColor: '#f8fafc', marginBottom: 12 },
  filterTabsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  filterTabItem: { flex: 1, paddingVertical: 6, borderRadius: 6, backgroundColor: '#f1f5f9', alignItems: 'center', borderWidth: 1, borderColor: '#e2e8f0' },
  filterTabItemActive: { backgroundColor: '#1e3a8a', borderColor: '#1e3a8a' },
  filterTabText: { fontSize: 12, fontWeight: 'bold', color: '#64748b' },
  filterTabTextActive: { color: '#ffffff' },
  searchResultsScroll: { maxHeight: 200, width: '100%' },
  resultRowItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  resultItemName: { fontSize: 13, fontWeight: 'bold', color: '#334155' },
  userResultInfo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  userResultAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#cbd5e1' },
  resultActionBtn: { backgroundColor: '#f97316', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
  resultActionBtnText: { color: '#ffffff', fontSize: 11, fontWeight: 'bold' },
  noResultsText: { fontSize: 12, color: '#64748b', fontStyle: 'italic', textAlign: 'center', marginTop: 10 }
});
