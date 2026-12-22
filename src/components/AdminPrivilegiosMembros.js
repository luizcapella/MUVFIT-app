import React from 'react';
import { View, Text, TouchableOpacity, Image, ScrollView } from 'react-native';

export default function AdminPrivilegiosMembros({
  isOpen,
  setIsOpen,
  membros = [],
  creatorId,
  onToggleAdmin
}) {
  if (!isOpen) return null;

  return (
    <View style={{ marginBottom: 16, backgroundColor: '#FFFFFF', borderRadius: 8, borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden' }}>
      {/* CABEÇALHO DA ABA DE PRIVILÉGIOS */}
      <TouchableOpacity
        onPress={() => setIsOpen(!isOpen)}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, backgroundColor: '#F8FAFC', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' }}
      >
        <Text style={{ fontSize: 14, fontWeight: '700', color: '#1E3A8A' }}>
          🛡️ PRIVILÉGIOS DE MEMBROS ({membros.length})
        </Text>
        <Text style={{ fontSize: 12, color: '#64748B', fontWeight: 'bold' }}>
          {isOpen ? '▲' : '▼'}
        </Text>
      </TouchableOpacity>

      <ScrollView style={{ maxHeight: 350, padding: 12 }}>
        {membros.length === 0 ? (
          <Text style={{ fontSize: 13, color: '#64748B', fontStyle: 'italic', textAlign: 'center', paddingVertical: 16 }}>
            Nenhum membro aprovado nesta liga ainda.
          </Text>
        ) : (
          membros.map((membro) => {
            const isCreator = String(membro.user_id) === String(creatorId);
            const isAdmin = Boolean(membro.is_admin);

            return (
              <View
                key={membro.id || membro.user_id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 10,
                  borderBottomWidth: 1,
                  borderBottomColor: '#F1F5F9'
                }}
              >
                {/* Foto + Nome + Status */}
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, paddingRight: 8 }}>
                  <Image
                    source={{ uri: membro.avatar || 'https://via.placeholder.com/100' }}
                    style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: '#CBD5E1', marginRight: 10 }}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: 'bold', color: '#1E293B' }} numberOfLines={1}>
                      {membro.name || 'Membro MuvFit'}
                    </Text>
                    <Text style={{ fontSize: 11, color: '#64748B' }}>
                      {isCreator ? 'Criador da Liga' : isAdmin ? 'Administrador' : membro.status}
                    </Text>
                  </View>
                </View>

                {/* Botão de Ação */}
                {isCreator ? (
                  <View style={{ backgroundColor: '#FEF08A', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6 }}>
                    <Text style={{ fontSize: 11, fontWeight: 'bold', color: '#854D0E' }}>👑 Criador</Text>
                  </View>
                ) : (
                  <TouchableOpacity
                    onPress={() => onToggleAdmin && onToggleAdmin(membro)}
                    style={{
                      backgroundColor: isAdmin ? '#DC2626' : '#2563EB',
                      paddingVertical: 7,
                      paddingHorizontal: 12,
                      borderRadius: 6
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: 'bold' }}>
                      {isAdmin ? 'Remover Admin' : 'Tornar Admin'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
