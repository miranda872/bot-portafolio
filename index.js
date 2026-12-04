const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
});

async function iniciarBaseDeDatos() {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS mensajes_chat (
                id SERIAL PRIMARY KEY,
                remitente VARCHAR(50) DEFAULT 'Visitante',
                mensaje TEXT NOT NULL,
                fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);
        console.log(" Base de datos lista.");
    } catch (error) {
        console.error(" Error de BD:", error);
    }
}
iniciarBaseDeDatos();

app.post('/api/chat', async (req, res) => {
    const mensajeUsuario = req.body.mensaje;

    try {
        await pool.query('INSERT INTO mensajes_chat (mensaje) VALUES ($1)', [mensajeUsuario]);

        const response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents: mensajeUsuario,
            config: {
                systemInstruction: `Eres el asistente virtual del portafolio de [Miranda Añanguren]. 
                Responde de forma amable, profesional y breve (máximo 2 o 3 líneas). 
                Sus habilidades principales son: [Python, CSS, Html, JavaScript, etc.]. 
                Si alguien quiere contactarlo o contratarlo, pídele que deje su correo o número en este chat porque los mensajes quedan guardados.`
            }
        });

        res.json({ respuesta: response.text });

    } catch (error) {
        console.error("Error:", error);
        res.status(500).json({ respuesta: "Error de conexión temporal con la IA. Intenta de nuevo." });
    }
});

app.get('/api/mensajes', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT * FROM mensajes_chat ORDER BY fecha DESC');
        res.json(resultado.rows);
    } catch (error) {
        res.status(500).json({ error: "Error al leer la base de datos" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(` Bot encendido en el puerto ${PORT}`);
});