import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Button, Dimensions, ActivityIndicator } from 'react-native';
import { LineChart } from 'react-native-chart-kit';

// IP confirmado do seu computador que respondeu no navegador do celular
const SEU_IP_LOCAL = '192.168.0.146'; 

export default function App() {
  const [carregando, setCarregando] = useState(true);
  const [dadosBucket, setDadosBucket] = useState(null);

  const buscarDados = async () => {
    setCarregando(true);
    try {
      const response = await fetch(`http://${SEU_IP_LOCAL}:3000/api/historico/posto_centro_01`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json'
        }
      });
      
      const json = await response.json();
      
      if (json && json.length > 0) {
        // Guarda a lista completa de blocos para juntar tudo na função do gráfico
        setDadosBucket(json); 
      } else {
        setDadosBucket(null);
      }
    } catch (error) {
      console.error("Erro ao buscar dados do servidor:", error);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    buscarDados();
  }, []);

  // Extrai e junta as leituras de todos os blocos de horas recebidos
  const extrairTodasLeituras = () => {
    if (!dadosBucket) return [];
    
    let todas = [];
    if (Array.isArray(dadosBucket)) {
      dadosBucket.forEach(bloco => {
        if (bloco.leituras && Array.isArray(bloco.leituras)) {
          todas = todas.concat(bloco.leituras);
        }
      });
    } else if (dadosBucket.leituras) {
      todas = dadosBucket.leituras;
    }
    
    // Ordena por horário para o gráfico fazer sentido cronológico
    return todas.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  };

  // Prepara as informações estruturadas para o LineChart
  const obterDadosGrafico = (listaLeituras) => {
    if (listaLeituras.length === 0) return null;
    
    // Pega as últimas 5 leituras reais do banco
    const ultimasLeituras = listaLeituras.slice(-5);

    const labels = ultimasLeituras.map(l => {
      const d = new Date(l.timestamp);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    });

    const valores = ultimasLeituras.map(l => l.temperatura);

    return {
      labels: labels,
      datasets: [{ data: valores }]
    };
  };

  const listaTotalLeituras = extrairTodasLeituras();
  const dadosGrafico = listaTotalLeituras.length > 0 ? obterDadosGrafico(listaTotalLeituras) : null;
  const ultimaLeitura = listaTotalLeituras[listaTotalLeituras.length - 1];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Painel Smart Health 🏥</Text>
      <Text style={styles.subtitle}>Geladeira: posto_centro_01</Text>

      {carregando ? (
        <ActivityIndicator size="large" color="#007bff" />
      ) : dadosBucket && listaTotalLeituras.length > 0 ? (
        <View style={styles.conteudo}>
          <View style={styles.card}>
            <Text style={styles.cardText}>Painel de Monitoramento Ativo</Text>
            <Text style={styles.tempText}>
              Última Temp: {ultimaLeitura?.temperatura}°C
            </Text>
          </View>

          {dadosGrafico ? (
            <View style={styles.graficoContainer}>
              <Text style={styles.graficoTitle}>Variação da Temperatura nos Últimos Minutos</Text>
              <LineChart
                data={dadosGrafico}
                width={Dimensions.get('window').width - 40}
                height={220}
                yAxisSuffix="°C"
                chartConfig={{
                  backgroundColor: '#ffffff',
                  backgroundGradientFrom: '#ffffff',
                  backgroundGradientTo: '#ffffff',
                  decimalPlaces: 1,
                  color: (opacity = 1) => `rgba(0, 123, 255, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(51, 51, 51, ${opacity})`,
                  style: { borderRadius: 16 },
                  propsForDots: { r: '5', strokeWidth: '2', stroke: '#007bff' }
                }}
                bezier
                style={{ marginVertical: 8, borderRadius: 16 }}
              />
            </View>
          ) : (
            <Text style={styles.erroText}>Sem leituras suficientes para gerar o gráfico.</Text>
          )}
        </View>
      ) : (
        <Text style={styles.erroText}>Nenhum dado encontrado no banco.</Text>
      )}

      <Button title="Atualizar Dados" onPress={buscarDados} color="#007bff" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa', alignItems: 'center', justifyContent: 'center', padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 20 },
  conteudo: { width: '100%', alignItems: 'center' },
  card: { padding: 20, backgroundColor: '#fff', borderRadius: 12, marginBottom: 20, width: '100%', elevation: 3, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 4 },
  cardText: { fontSize: 16, color: '#444' },
  tempText: { fontSize: 24, fontWeight: 'bold', color: '#dc3545', marginTop: 10 },
  graficoContainer: { alignItems: 'center', marginVertical: 10 },
  graficoTitle: { fontSize: 14, fontWeight: 'bold', color: '#555', marginBottom: 5 },
  erroText: { marginVertical: 20, color: '#666' }
});