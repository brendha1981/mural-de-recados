// App.js
import React, { useEffect, useState, useCallback } from "react";
import {
  SafeAreaView,
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
} from "react-native";

const API_URL = "https://api-mural.onrender.com/recados";

// colors requested
const POSTIT_COLORS = ["#0B3D91", "#FF007F", "#FFFF33"]; // azul escuro, rosa neon, amarelo neon

export default function App() {
  const [recados, setRecados] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [autor, setAutor] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [sortingAZ, setSortingAZ] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRecados = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setRecados(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn("Erro ao buscar recados:", err);
      Alert.alert("Erro", "Não foi possível carregar recados.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchRecados();
  }, [fetchRecados]);

  // envia recado com timestamp local no campo "data"
  const enviarRecado = async () => {
    const autorTrim = autor.trim();
    const mensagemTrim = mensagem.trim();
    if (!autorTrim || !mensagemTrim) {
      Alert.alert("Atenção", "Preencha nome e recado.");
      return;
    }

    try {
      const payload = {
        autor: autorTrim,
        mensagem: mensagemTrim,
        data: new Date().toISOString(),
      };

      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      // fechar modal e limpar campos
      setModalVisible(false);
      setAutor("");
      setMensagem("");

      // recarregar recados
      await fetchRecados();
    } catch (err) {
      console.error("Erro ao enviar recado:", err);
      Alert.alert("Erro", "Não foi possível enviar o recado.");
    }
  };

  const ordenarAZ = () => {
    setSortingAZ((s) => !s);
    // se for ativar ordenação, ordena; se desativar, recarrega a ordem original via fetch
    if (!sortingAZ) {
      // ordenar localmente
      const copia = [...recados].sort((a, b) => {
        const A = (a.autor || "").toLowerCase();
        const B = (b.autor || "").toLowerCase();
        if (A < B) return -1;
        if (A > B) return 1;
        return 0;
      });
      setRecados(copia);
    } else {
      // volta à ordem original recarregando (opcional)
      fetchRecados();
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchRecados();
  };

  const renderPostIt = ({ item, index }) => {
    const color = POSTIT_COLORS[index % POSTIT_COLORS.length];
    const textColor = color === "#FFFF33" ? "#222" : "#fff";

    const dataRaw = item.data || item.createdAt || "";
    let dataFormatada = "";
    if (dataRaw) {
      const d = new Date(dataRaw);
      if (!isNaN(d)) {
        dataFormatada = d.toLocaleString("pt-BR", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      }
    }

    return (
      <View style={[styles.postItContainer]}>
        <View style={[styles.postIt, { backgroundColor: color }]}>
          <Text style={[styles.postItAutor, { color: textColor }]}>
            {item.autor || "Anônimo"}
          </Text>
          <Text style={[styles.postItMensagem, { color: textColor }]}>
            {item.mensagem}
          </Text>

          <View style={styles.postItFooter}>
            <Text style={[styles.postItData, { color: color === "#FFFF33" ? "#222" : "#eee" }]}>
              {dataFormatada}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.header}>Mural de Recados</Text>

      <TouchableOpacity style={styles.sortButton} onPress={ordenarAZ}>
        <Text style={styles.sortButtonText}>{sortingAZ ? "Ordenação: A-Z (ON)" : "Ordenar A-Z"}</Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#ff9900" />
        </View>
      ) : (
        <FlatList
          data={recados}
          keyExtractor={(item, idx) => (item.id != null ? String(item.id) : String(idx))}
          renderItem={renderPostIt}
          numColumns={2}
          contentContainerStyle={styles.listContent}
          columnWrapperStyle={{ justifyContent: "space-between" }}
          refreshing={refreshing}
          onRefresh={onRefresh}
          ListEmptyComponent={() => (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>Ainda não há recados.</Text>
            </View>
          )}
        />
      )}

      {/* Floating + button */}
      <Pressable
        style={styles.fab}
        onPress={() => {
          setModalVisible(true);
        }}
        accessibilityLabel="Adicionar recado"
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      {/* Modal para adicionar recado */}
      <Modal
        visible={modalVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          {/* Pressable overlay para fechar ao tocar fora */}
        </Pressable>

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalCenter}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Adicionar Recado</Text>

            <TextInput
              placeholder="Seu nome"
              value={autor}
              onChangeText={setAutor}
              style={styles.input}
              returnKeyType="next"
            />
            <TextInput
              placeholder="Digite seu recado aqui..."
              value={mensagem}
              onChangeText={setMensagem}
              style={[styles.input, styles.textarea]}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, { marginRight: 8 }]}
                onPress={() => {
                  setModalVisible(false);
                }}
              >
                <Text style={styles.modalBtnText}>Fechar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnPrimary]}
                onPress={enviarRecado}
              >
                <Text style={[styles.modalBtnText, { color: "#111" }]}>Enviar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f2f2f2" },
  header: {
    fontSize: 32,
    fontWeight: "700",
    color: "#ff9900",
    textAlign: "center",
    marginTop: 12,
    marginBottom: 10,
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 2,
  },
  sortButton: {
    alignSelf: "center",
    backgroundColor: "#ffcc00",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  sortButtonText: {
    fontSize: 14,
    fontWeight: "600",
  },
  loadingWrap: { flex: 1, justifyContent: "center", alignItems: "center" },
  listContent: { paddingHorizontal: 12, paddingBottom: 120, paddingTop: 6 },
  postItContainer: {
    flex: 1,
    paddingHorizontal: 6,
    marginBottom: 12,
  },
  postIt: {
    borderRadius: 10,
    padding: 12,
    minHeight: 140,
    justifyContent: "space-between",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
    transform: [{ rotate: "-2deg" }],
  },
  postItAutor: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 6,
  },
  postItMensagem: {
    fontSize: 14,
    flexShrink: 1,
  },
  postItFooter: {
    marginTop: 10,
    alignSelf: "flex-end",
    backgroundColor: "rgba(255,255,255,0.16)",
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 6,
  },
  postItData: {
    fontSize: 12,
    fontStyle: "italic",
  },

  fab: {
    position: "absolute",
    right: 20,
    bottom: 24,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#ffcc00",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  fabText: { fontSize: 36, lineHeight: 36, color: "#111" },

  /* Modal */
  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  modalCenter: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 18,
    zIndex: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: "700", marginBottom: 8, textAlign: "center" },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
    fontSize: 14,
  },
  textarea: { minHeight: 90 },
  modalButtons: { flexDirection: "row", justifyContent: "flex-end" },
  modalBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#ddd",
  },
  modalBtnPrimary: { backgroundColor: "#ffcc00", marginLeft: 6 },
  modalBtnText: { fontWeight: "700" },

  emptyWrap: { padding: 40, alignItems: "center" },
  emptyText: { color: "#666" },
});
