import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  StyleSheet,
} from 'react-native';

export default function NotificationsModal({
  visible,
  onClose,
  notifications = [],
  onDeleteNotification,
}) {
  const [selectedDetail, setSelectedDetail] = useState(null);

  const getPhotos = (item) => {
    const snap = item?.workout_snapshot || {};
    if (Array.isArray(snap.all_photos) && snap.all_photos.length > 0) {
      return snap.all_photos.filter(Boolean);
    }
    return [snap.evidence_url, snap.evidence_url_2, snap.evidence_url_3].filter(Boolean);
  };

  const handleCloseList = () => {
    setSelectedDetail(null);
    if (onClose) onClose();
  };

  return (
    <>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={handleCloseList}
      >
        <View style={styles.backdrop}>
          <View style={styles.cardContainer}>
            <View style={styles.header}>
              <Text style={styles.headerTitle}>📬 Notificações</Text>
              <TouchableOpacity onPress={handleCloseList}>
                <Text style={styles.closeText}>Fechar</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {notifications.length === 0 ? (
                <Text style={styles.emptyText}>Nenhuma notificação por aqui.</Text>
              ) : (
                notifications.map((item) => {
                  const snap = item.workout_snapshot || {};
                  const photos = getPhotos(item);
                  const isRejected = item.type === 'workout_rejected';

                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.notifCard,
                        { borderColor: isRejected ? '#FECACA' : '#BBF7D0' },
                      ]}
                    >
                      <TouchableOpacity
                        style={{ flex: 1 }}
                        onPress={() => setSelectedDetail(item)}
                      >
                        <Text style={styles.notifMeta}>
                          {item.league_name || 'Liga'} • {snap.activity || 'Treino'}
                        </Text>
                        <Text style={styles.notifDate}>
                          {snap.date || ''}
                          {snap.start_time
                            ? ` • ${snap.start_time}${snap.end_time ? `–${snap.end_time}` : ''}`
                            : ''}
                        </Text>
                        <Text style={styles.notifMessage}>{item.message}</Text>
                        <Text style={styles.detailLink}>
                          Ver detalhes e fotos ({photos.length}) →
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          if (selectedDetail?.id === item.id) {
                            setSelectedDetail(null);
                          }
                          if (onDeleteNotification) {
                            onDeleteNotification(item.id);
                          }
                        }}
                        style={styles.deleteBtn}
                      >
                        <Text style={styles.deleteIcon}>🗑️</Text>
                      </TouchableOpacity>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal
        visible={!!selectedDetail}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedDetail(null)}
      >
        <View style={styles.detailBackdrop}>
          <View style={styles.detailContainer}>
            {selectedDetail && (() => {
              const snap = selectedDetail.workout_snapshot || {};
              const photos = getPhotos(selectedDetail);

              return (
                <ScrollView showsVerticalScrollIndicator={false}>
                  <Text style={styles.detailTitle}>Detalhes do Treino</Text>
                  <Text style={styles.detailLine}>
                    Liga:{' '}
                    <Text style={styles.bold}>
                      {selectedDetail.league_name || 'Liga'}
                    </Text>
                  </Text>
                  <Text style={styles.detailLine}>
                    Modalidade:{' '}
                    <Text style={styles.bold}>{snap.activity || 'Treino'}</Text>
                  </Text>
                  <Text style={styles.detailLine}>
                    Data/Hora:{' '}
                    <Text style={styles.bold}>
                      {snap.date || '-'} {snap.start_time || ''}
                      {snap.end_time ? `–${snap.end_time}` : ''}
                    </Text>
                  </Text>
                  {snap.rejection_reason ? (
                    <Text style={styles.rejectReason}>
                      Motivo da rejeição: {snap.rejection_reason}
                    </Text>
                  ) : null}
                  <Text style={styles.detailMessage}>{selectedDetail.message}</Text>

                  {photos.length > 0 ? (
                    photos.map((uri, idx) => (
                      <Image
                        key={`${uri}_${idx}`}
                        source={{ uri }}
                        style={styles.photo}
                        resizeMode="cover"
                      />
                    ))
                  ) : (
                    <Text style={styles.noPhotoText}>
                      Nenhuma foto anexada neste envio.
                    </Text>
                  )}

                  <TouchableOpacity
                    onPress={() => setSelectedDetail(null)}
                    style={styles.detailCloseBtn}
                  >
                    <Text style={styles.detailCloseText}>Fechar detalhes</Text>
                  </TouchableOpacity>
                </ScrollView>
              );
            })()}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.65)',
    justifyContent: 'center',
    padding: 16,
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    maxHeight: '82%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  closeText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#EF4444',
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748B',
    paddingVertical: 24,
  },
  notifCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  notifMeta: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#1E3A8A',
  },
  notifDate: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  notifMessage: {
    fontSize: 13,
    color: '#0F172A',
    marginTop: 6,
  },
  detailLink: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#F97316',
    marginTop: 6,
  },
  deleteBtn: {
    padding: 6,
    backgroundColor: '#FEE2E2',
    borderRadius: 8,
  },
  deleteIcon: {
    fontSize: 14,
  },
  detailBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.75)',
    justifyContent: 'center',
    padding: 16,
  },
  detailContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    maxHeight: '85%',
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E3A8A',
    marginBottom: 8,
  },
  detailLine: {
    fontSize: 13,
    color: '#334155',
    marginBottom: 4,
  },
  bold: {
    fontWeight: 'bold',
  },
  rejectReason: {
    fontSize: 13,
    color: '#B91C1C',
    fontWeight: '700',
    marginTop: 6,
  },
  detailMessage: {
    fontSize: 13,
    color: '#0F172A',
    marginVertical: 8,
  },
  photo: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    marginBottom: 10,
    backgroundColor: '#E2E8F0',
  },
  noPhotoText: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 12,
  },
  detailCloseBtn: {
    backgroundColor: '#1E3A8A',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 6,
  },
  detailCloseText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
