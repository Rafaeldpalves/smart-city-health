const express = require('express');
const { MongoClient } = require('mongodb');

const app = express();
app.use(express.json());

const url = 'mongodb://localhost:27017';
const client = new MongoClient(url);
const dbName = 'smart_city_health';
let db;

async function conectarBanco() {
    try {
        await client.connect();
        db = client.db(dbName);
        console.log("🍃 Conectado com sucesso ao MongoDB!");
    } catch (erro) {
        console.error("❌ Erro ao conectar ao MongoDB. Verifique se o Compass está aberto:", erro);
    }
}
conectarBanco();

// ROTA DE INGESTÃO (O sensor envia dados para cá)
app.post('/api/telemetria', async (req, res) => {
    const { geladeira_id, temperatura } = req.body;
    
    if (!geladeira_id || temperatura === undefined) {
        return res.status(400).json({ error: "Envie geladeira_id e temperatura." });
    }

    const agora = new Date();
    const inicioDaHora = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate(), agora.getHours());

    try {
        const colecao = db.collection('historico_vacinas');
        
        await colecao.updateOne(
            { geladeira_id: geladeira_id, data_hora_bucket: inicioDaHora },
            {
                $inc: { quantidade_leituras: 1 },
                $push: { 
                    leituras: { timestamp: agora, temperatura: parseFloat(temperatura) } 
                }
            },
            { upsert: true }
        );

        res.status(201).json({ status: "Sucesso", mensagem: "Dado persistido no Bucket." });
    } catch (erro) {
        res.status(500).json({ error: "Erro interno no servidor." });
    }
});

// ROTA DE BUSCA (O app mobile lê os dados daqui)
app.get('/api/historico/:geladeira_id', async (req, res) => {
    const { geladeira_id } = req.params;
    try {
        const colecao = db.collection('historico_vacinas');
        const dados = await colecao.find({ geladeira_id }).sort({ data_hora_bucket: -1 }).limit(5).toArray();
        res.json(dados);
    } catch (erro) {
        res.status(500).json({ error: "Erro ao buscar histórico." });
    }
});

app.listen(3000, () => console.log('🚀 API IoT rodando em http://localhost:3000'));